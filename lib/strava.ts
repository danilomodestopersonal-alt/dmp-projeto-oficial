import {activityGearId,automaticCycling,mergeStravaActivity} from '@/lib/performance-cycling';
import {resolveStravaGears} from '@/lib/strava-gears';
import { pool } from "@/lib/db";
import type {
  PerformanceActivity,
  PerformanceActivityType,
  PerformanceCyclingKind,
  PerformanceData,
} from "@/types/performance";

const CONNECTION_ID = "strava_connection_v1";
const PERFORMANCE_ID = "performance_v1";

const DETAIL_REQUEST_LIMIT = 80;

export type StravaConnection = {
  version: 1;
  athleteId: number | string;
  athleteName: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  scopes: string[];
  connectedAt: string;
  lastSyncAt?: string | null;
  lastSync?: {
    fetched: number;
    added: number;
    updated: number;
  } | null;
};

type StravaTokenResponse = {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  scope?: string;
  athlete?: {
    id: number | string;
    firstname?: string;
    lastname?: string;
    username?: string;
  };
};

type StravaSummaryActivity = {
  id: number | string;
  name: string;
  distance?: number;
  moving_time?: number;
  elapsed_time?: number;
  total_elevation_gain?: number;
  sport_type?: string;
  type?: string;
  start_date?: string;
  start_date_local?: string;
  average_speed?: number;
  max_speed?: number;
  gear_id?: string | null;
};

type StravaDetailedActivity = StravaSummaryActivity & {
  description?: string | null;
  calories?: number | null;
  average_heartrate?: number | null;
  max_heartrate?: number | null;
  average_watts?: number | null;
  weighted_average_watts?: number | null;
  max_watts?: number | null;
  suffer_score?: number | null;
  gear_id?: string | null;
  gear?: {
    id?: string;
    name?: string;
  } | null;
};

// Keep the original decimal digits before JavaScript rounds large JSON numbers.
async function stravaJson(response:Response){
  return JSON.parse(await response.text(),(key:string,value:unknown,context?:{source?:string})=>{
    if(key!=="id"||typeof value!=="number")return value;
    const digits=context?.source??(Number.isSafeInteger(value)?String(value):"");
    if(!/^[0-9]+$/.test(digits))throw new Error("Identificador Strava inválido.");
    return digits;
  });
}
function validStravaId(id:unknown){
  return typeof id==="string"&&/^[1-9][0-9]{0,19}$/.test(id);
}
function validToken(token:StravaTokenResponse){
  return typeof token?.access_token==="string"&&Boolean(token.access_token.trim())&&
    Number.isSafeInteger(token.expires_at)&&token.expires_at>Math.floor(Date.now()/1000)&&
    (token.refresh_token==null||typeof token.refresh_token==="string");
}

export function stravaConfigured() {
  return Boolean(
    process.env.STRAVA_CLIENT_ID &&
      process.env.STRAVA_CLIENT_SECRET,
  );
}

export function stravaRedirectUri(requestUrl: string) {
  return (
    process.env.STRAVA_REDIRECT_URI ||
    new URL("/api/strava/callback", requestUrl).toString()
  );
}

export async function getConnection(): Promise<StravaConnection | null> {
  const result = await pool.query(
    "SELECT payload FROM dmp_data WHERE id = $1",
    [CONNECTION_ID],
  );

  return (
    (result.rows[0]?.payload as StravaConnection | undefined) ?? null
  );
}

export async function saveConnection(connection: StravaConnection) {
  await pool.query(
    `INSERT INTO dmp_data (id, payload, updated_at)
     VALUES ($1, $2, NOW())
     ON CONFLICT (id)
     DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
    [CONNECTION_ID, JSON.stringify(connection)],
  );
}

export async function deleteConnection() {
  await pool.query(
    "DELETE FROM dmp_data WHERE id = $1",
    [CONNECTION_ID],
  );
}

function basicAuth() {
  return Buffer.from(
    `${process.env.STRAVA_CLIENT_ID}:${process.env.STRAVA_CLIENT_SECRET}`,
  ).toString("base64");
}

export async function exchangeAuthorizationCode(
  code: string,
  requestUrl: string,
) {
  if (!stravaConfigured()) {
    throw new Error("Strava não configurado no servidor.");
  }

  const body = new URLSearchParams({
    client_id: process.env.STRAVA_CLIENT_ID!,
    client_secret: process.env.STRAVA_CLIENT_SECRET!,
    code,
    grant_type: "authorization_code",
  });

  const response = await fetch(
    "https://www.strava.com/oauth/token",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new Error(
      `Strava recusou a autorização (${response.status}).`,
    );
  }

  const token =
    (await stravaJson(response)) as StravaTokenResponse;

  if (
    !validToken(token) ||
    !token.refresh_token ||
    !token.athlete || !validStravaId(token.athlete.id)
  ) {
    throw new Error(
      "Resposta de autorização do Strava incompleta.",
    );
  }

  const name =
    [
      token.athlete.firstname,
      token.athlete.lastname,
    ]
      .filter(Boolean)
      .join(" ") ||
    token.athlete.username ||
    `Atleta ${token.athlete.id}`;

  const connection: StravaConnection = {
    version: 1,
    athleteId: token.athlete.id,
    athleteName: name,
    accessToken: token.access_token,
    refreshToken: token.refresh_token,
    expiresAt: token.expires_at,
    scopes: token.scope
      ? token.scope
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean)
      : [],
    connectedAt: new Date().toISOString(),
    lastSyncAt: null,
    lastSync: null,
  };

  await saveConnection(connection);

  return connection;
}

export async function getValidAccessToken(
  connection: StravaConnection,
) {
  if (
    connection.expiresAt >
    Math.floor(Date.now() / 1000) + 300
  ) {
    return {
      accessToken: connection.accessToken,
      connection,
    };
  }

  const body = new URLSearchParams({
    client_id: process.env.STRAVA_CLIENT_ID!,
    client_secret: process.env.STRAVA_CLIENT_SECRET!,
    grant_type: "refresh_token",
    refresh_token: connection.refreshToken,
  });

  const response = await fetch(
    "https://www.strava.com/oauth/token",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new Error(
      `Não foi possível renovar o acesso ao Strava (${response.status}).`,
    );
  }

  const token =
    (await stravaJson(response)) as StravaTokenResponse;

  if(!validToken(token))throw new Error("Renovação do Strava incompleta.");
  const next: StravaConnection = {
    ...connection,
    accessToken: token.access_token,
    refreshToken:
      token.refresh_token || connection.refreshToken,
    expiresAt: token.expires_at,
    scopes: token.scope
      ? token.scope
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean)
      : connection.scopes,
  };

  await saveConnection(next);

  return {
    accessToken: next.accessToken,
    connection: next,
  };
}

function activityType(
  sportType: string,
): PerformanceActivityType {
  const value = sportType.toLowerCase();

  if (
    value.includes("ride") ||
    value.includes("cycling") ||
    value.includes("handcycle")
  ) {
    return "CYCLING";
  }

  if (value.includes("run")) {
    return "RUNNING";
  }

  if (value.includes("tennis")) {
    return "TENNIS";
  }

  if (value.includes("pilates")) {
    return "PILATES";
  }

  if (
    value.includes("weight") ||
    value.includes("workout") ||
    value.includes("crossfit")
  ) {
    return "STRENGTH";
  }

  return "OTHER";
}


function round(value: number, decimals = 1) {
  const f = 10 ** decimals;
  return Math.round(value * f) / f;
}

export function convertActivity(
  item: StravaSummaryActivity | StravaDetailedActivity,
): PerformanceActivity {
  const sport =
    item.sport_type ||
    item.type ||
    "Workout";

  const localDate = (
    item.start_date_local ||
    item.start_date ||
    new Date().toISOString()
  ).slice(0, 10);

  const avgKmh = item.average_speed
    ? round(item.average_speed * 3.6, 1)
    : null;

  const maxKmh = item.max_speed
    ? round(item.max_speed * 3.6, 1)
    : null;

  const detailed =
    item as StravaDetailedActivity;

  const details = [`Strava • ${sport}`];

  if (avgKmh) {
    details.push(`média ${avgKmh} km/h`);
  }

  if (maxKmh) {
    details.push(`máx. ${maxKmh} km/h`);
  }

  const timestamp =
    new Date().toISOString();

  const gearName =
    detailed.gear?.name || null;

  return {
    id: `strava-${item.id}`,
    date: localDate,
    type: activityType(sport),
    title: item.name || sport,

    distanceKm: item.distance
      ? round(item.distance / 1000, 3)
      : 0,

    durationMinutes: item.moving_time
      ? Math.max(
          1,
          Math.round(item.moving_time / 60),
        )
      : null,

    elapsedMinutes: item.elapsed_time
      ? Math.max(
          1,
          Math.round(item.elapsed_time / 60),
        )
      : null,

    elevationMeters:
      item.total_elevation_gain
        ? round(item.total_elevation_gain, 1)
        : 0,

    elevationLossMeters: null,

    averageSpeedKmh: avgKmh,
    maxSpeedKmh: maxKmh,

    heartRateAverage:
      detailed.average_heartrate != null
        ? round(detailed.average_heartrate, 1)
        : null,

    heartRateMax:
      detailed.max_heartrate != null
        ? round(detailed.max_heartrate, 1)
        : null,

    powerAverage:
      detailed.average_watts != null
        ? round(detailed.average_watts, 1)
        : null,

    powerWeighted:
      detailed.weighted_average_watts != null
        ? round(
            detailed.weighted_average_watts,
            1,
          )
        : null,

    powerMax:
      detailed.max_watts != null
        ? round(detailed.max_watts, 1)
        : null,

    calories:
      detailed.calories != null
        ? round(detailed.calories, 0)
        : null,

    relativeEffort:
      detailed.suffer_score != null
        ? round(detailed.suffer_score, 0)
        : null,

    gearName,
    gearId: detailed.gear_id || detailed.gear?.id || null,
    stravaSportType: sport,
    ...(activityType(sport) === "CYCLING" ? automaticCycling(sport) : {cyclingKind:null}),

    description:
      detailed.description || null,

    notes: details.join(" • "),

    source: "STRAVA",
    externalId: String(item.id),
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

function hasDetailedData(
  activity: PerformanceActivity,
) {
  return Boolean(
    activity.elapsedMinutes != null ||
      activity.heartRateAverage != null ||
      activity.powerAverage != null ||
      activity.calories != null ||
      activity.gearName ||
      activity.description,
  );
}

function similarLegacy(
  existing: PerformanceActivity,
  incoming: PerformanceActivity,
) {
  if (existing.date !== incoming.date) {
    return false;
  }

  const sameTitle =
    existing.title.trim().toLowerCase() ===
    incoming.title.trim().toLowerCase();

  const distA =
    existing.distanceKm ?? 0;

  const distB =
    incoming.distanceKm ?? 0;

  const closeDistance =
    Math.abs(distA - distB) <= 0.15;

  const timeA =
    existing.durationMinutes ?? 0;

  const timeB =
    incoming.durationMinutes ?? 0;

  const closeTime =
    !timeA ||
    !timeB ||
    Math.abs(timeA - timeB) <= 4;

  return (
    sameTitle &&
    closeDistance &&
    closeTime
  );
}

async function fetchActivities(
  accessToken: string,
  after: number,
) {
  const all: StravaSummaryActivity[] = [];

  for (let page = 1; page <= 5; page += 1) {
    const url = new URL(
      "https://www.strava.com/api/v3/athlete/activities",
    );

    url.searchParams.set(
      "after",
      String(after),
    );

    url.searchParams.set(
      "page",
      String(page),
    );

    url.searchParams.set(
      "per_page",
      "200",
    );

    const response = await fetch(
      url,
      {
        signal: AbortSignal.timeout(15000),
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      },
    );

    if (!response.ok) {
      throw new Error(
        `Strava não retornou as atividades (${response.status}).`,
      );
    }

    const chunk =
      (await stravaJson(response)) as StravaSummaryActivity[];

    if(!Array.isArray(chunk)||chunk.some(item=>!validStravaId(item?.id)))
      throw new Error("Lista de atividades do Strava inválida.");
    all.push(...chunk);

    if (chunk.length < 200) {
      break;
    }
  }

  return all;
}

async function fetchActivityDetails(
  accessToken: string,
  activityId: number | string,
  timeoutMs = 12000,
) {
  const response = await fetch(
    `https://www.strava.com/api/v3/activities/${activityId}`,
    {
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    },
  );

  if (!response.ok) {
    if (response.status === 404) {
      return null;
    }

    if (response.status === 429) {
      throw new Error(
        "O Strava informou que o limite de sincronização foi atingido. Tente novamente mais tarde.",
      );
    }

    throw new Error(
      `Strava não retornou os detalhes da atividade (${response.status}).`,
    );
  }

  const detail=(await stravaJson(response)) as StravaDetailedActivity;
  if(!validStravaId(detail?.id)||String(detail.id)!==String(activityId))
    throw new Error("Detalhes incompatíveis com a atividade do Strava.");
  return detail;
}

async function enrichActivity(
  accessToken: string,
  activity: StravaSummaryActivity,
  timeoutMs = 12000,
) {
  const detail =
    await fetchActivityDetails(
      accessToken,
      activity.id,
      timeoutMs,
    );

  return detail
    ? convertActivity(detail)
    : convertActivity(activity);
}

export async function syncStrava() {
  const currentConnection =
    await getConnection();

  if (!currentConnection) {
    throw new Error(
      "Strava ainda não está conectado.",
    );
  }

  const {
    accessToken,
    connection,
  } = await getValidAccessToken(
    currentConnection,
  );

  const perfResult =
    await pool.query(
      "SELECT payload FROM dmp_data WHERE id = $1",
      [PERFORMANCE_ID],
    );

  const performance =
    (perfResult.rows[0]?.payload as
      | PerformanceData
      | undefined) ?? {
      version: 1,
      activities: [],
      goals: [],
      assessments: [],
      records: [],
    };

  const dates =
    performance.activities
      .map((a) => a.date)
      .filter(Boolean)
      .sort();

  const latestDate =
    dates[dates.length - 1];

  const baseline = latestDate
    ? new Date(
        `${latestDate}T00:00:00Z`,
      ).getTime()
    : Date.now() -
      90 *
        24 *
        60 *
        60 *
        1000;

  const after = Math.floor(
    (baseline -
      7 *
        24 *
        60 *
        60 *
        1000) /
      1000,
  );

  const raw =
    await fetchActivities(
      accessToken,
      after,
    );

  const resolved=await resolveStravaGears(accessToken,[...raw.map(a=>a.gear_id||''),...performance.activities.map(a=>activityGearId(a)||'')],performance.gears||[]);
  const incomingActivities:PerformanceActivity[]=[];
  let detailRequests=0,detailUnavailable=false;
  const detailDeadline=Date.now()+20000;
  for(const summary of raw){
    let incoming=convertActivity(summary);
    if(detailRequests<DETAIL_REQUEST_LIMIT&&!detailUnavailable){
      const remaining=detailDeadline-Date.now();
      if(remaining<=0)detailUnavailable=true;
      else {
        detailRequests++;
        try{incoming=await enrichActivity(accessToken,summary,Math.min(12000,remaining));}catch{
          // Stop on rate limits, transport failure or server error; retain saved details.
          detailUnavailable=true;
        }
      }
    }
    incomingActivities.push(incoming);
  }
  // A manual edit may have completed while Strava was responding. Merge into
  // the current row under the same row lock used by the Performance editor.
  const client=await pool.connect();let added=0,updated=0,total=0;
  try{
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',[PERFORMANCE_ID]);
    const row=(await client.query('SELECT payload FROM dmp_data WHERE id=$1 FOR UPDATE',[PERFORMANCE_ID])).rows[0];
    const latest:PerformanceData=row?.payload||{version:1,activities:[],goals:[],assessments:[],records:[]};
    const gears=resolved.gears.map(g=>{const live=latest.gears?.find(x=>x.id===g.id);return live?.kindSource==='MANUAL'?{...g,cyclingKind:live.cyclingKind,kindSource:live.kindSource}:g;});
    for(const live of latest.gears||[])if(!gears.some(g=>g.id===live.id))gears.push(live);
    const activities=[...latest.activities];
    for(const incoming of incomingActivities){
      let index=activities.findIndex(a=>a.externalId===incoming.externalId);
      if(index<0)index=activities.findIndex(a=>a.externalId?.startsWith('legacy-')&&similarLegacy(a,incoming));
      if(index>=0){activities[index]=mergeStravaActivity(activities[index],incoming,gears);updated++;}
      else{activities.push(mergeStravaActivity(undefined,incoming,gears));added++;}
    }
    // Resolve names for older activities too, without inventing or changing metrics.
    const final=activities.map(a=>a.source==='STRAVA'?mergeStravaActivity(a,{...a,gearId:activityGearId(a)},gears):a).sort((a,b)=>b.date.localeCompare(a.date));
    total=final.length;
    const note='Sincronização oficial Strava habilitada no DMP v4.7.1.';
    const nextPerformance:PerformanceData={...latest,activities:final,gears,metadata:{...latest.metadata,source:'STRAVA',notes:[...new Set([...(latest.metadata?.notes||[]),note])]}};
    await client.query('INSERT INTO dmp_data(id,payload,updated_at) VALUES($1,$2,clock_timestamp()) ON CONFLICT(id) DO UPDATE SET payload=EXCLUDED.payload,updated_at=clock_timestamp()',[PERFORMANCE_ID,JSON.stringify(nextPerformance)]);
    await client.query('COMMIT');
  }catch(e){await client.query('ROLLBACK').catch(()=>{});throw e;}finally{client.release();}

  const syncedConnection:
    StravaConnection = {
    ...connection,
    lastSyncAt:
      new Date().toISOString(),
    lastSync: {
      fetched: raw.length,
      added,
      updated,
    },
  };

  await saveConnection(
    syncedConnection,
  );

  return {
    fetched: raw.length,
    added,
    updated,
    total,
    gearWarning: resolved.unavailable?"Alguns equipamentos não responderam. Os nomes e tipos já conhecidos foram preservados.":null,
    detailWarning: detailUnavailable?"O Strava não entregou todos os detalhes nesta tentativa. Os dados já salvos foram preservados; tente sincronizar novamente mais tarde.":null,
    detailed: detailRequests,
    lastSyncAt:
      syncedConnection.lastSyncAt,
  };
}

export async function revokeStrava(
  connection: StravaConnection,
) {
  if (stravaConfigured()) {
    const token =
      connection.refreshToken ||
      connection.accessToken;

    try {
      await fetch(
        "https://www.strava.com/oauth/revoke",
        {
          method: "POST",
          headers: {
            Authorization: `Basic ${basicAuth()}`,
            "Content-Type":
              "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({
            token,
            token_type_hint:
              connection.refreshToken
                ? "refresh_token"
                : "access_token",
          }),
          cache: "no-store",
        },
      );
    } catch (error) {
      console.error(
        "Falha ao revogar token no Strava; removendo vínculo local mesmo assim.",
        error,
      );
    }
  }

  await deleteConnection();
}