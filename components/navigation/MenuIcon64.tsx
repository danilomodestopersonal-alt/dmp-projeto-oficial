import "./menu64.css";

type MenuItem = "today" | "finance" | "assessments-overview" | "workouts-overview";

/** Menu-only artwork. The enclosing button owns the label and selected state. */
export default function MenuIcon64({name}:{name:MenuItem}) {
  const common = {"data-menu64":name, "aria-hidden":true, focusable:false, fill:"currentColor"};
  if(name==="assessments-overview"){
    // Monochrome contours in the original 175 × 100 BIA logo coordinates.
    return <svg {...common} width="38" height="15" viewBox="21.5 28 140 55">
      <path fillRule="evenodd" d="M23 63.2V36l-1.5-2 4.7-5.7q4.4 3.8 4.4 8.1v11.3A19.7 19.7 0 1 1 23 63.2Zm7.5 0a12.2 12.2 0 1 0 24.4 0 12.2 12.2 0 1 0-24.4 0Z"/>
      <circle cx="78.3" cy="77.3" r="5.4"/>
      <circle cx="97.7" cy="33.7" r="5.4"/>
      <path d="M94 82.7V52q0-4.4 4-8.1l4.6 5.7-1.3 2v31.1ZM113.2 74.4c6.1 0 8.7-17.8 13.4-25.2 4.5-7.1 16.1-7.1 20.8 0 4.7 7.4 7.4 25.2 13.8 25.2v8.3c-12.3 0-14.8-15.5-20.6-27.7-1.6-3.5-5.5-3.5-7.1 0-5.3 12.2-7.9 27.7-20.3 27.7Z"/>
    </svg>;
  }
  if(name==="workouts-overview"){
    return <svg {...common} width="21" height="21" viewBox="0 0 24 24">
      <g transform="rotate(-35 12 12)">
        <rect x="8.9" y="10.5" width="6.2" height="3" rx=".3"/>
        <rect x="4.1" y="5.9" width="4" height="12.2" rx="1.15"/>
        <rect x="15.9" y="5.9" width="4" height="12.2" rx="1.15"/>
        <rect x=".8" y="8.3" width="2.5" height="7.4" rx=".85"/>
        <rect x="20.7" y="8.3" width="2.5" height="7.4" rx=".85"/>
      </g>
    </svg>;
  }
  // Transparent cutouts keep the door and clasp legible on either menu background.
  return <svg {...common} width="21" height="21" viewBox="0 0 24 24" stroke="none">
    {name==="today"?
      <path fillRule="evenodd" d="M1.3 10.48 10.7 2.5c.77-.63 1.76-.63 2.53 0l3.03 2.58V3.04c0-.38.2-.62.65-.62h2.47c.43 0 .62.25.62.62v5.28l2.66 2.24c.99.89.45 2.56-.85 2.56h-1.62v7.4c0 1.12-.68 1.72-1.75 1.72H5.56c-1.07 0-1.75-.6-1.75-1.72v-7.4H2.13c-1.33 0-1.8-1.8-.83-2.64ZM10.22 14.06h3.56q.8 0 .8.8v4.5q0 .8-.8.8h-3.56q-.8 0-.8-.8v-4.5q0-.8.8-.8Z"/>:
      <>
        <path d="M1.1 7.3V6.2c0-1.25.81-2.14 2.14-2.4l13-2.3c1.4-.25 2.3.48 2.3 1.77V4.5L4.6 6.15h15.14c1.52 0 2.54 1.08 2.54 2.53v1.29h-4.54a4.01 4.01 0 0 0 0 8.02h4.54v1.21c0 1.51-1 2.55-2.54 2.55H3.6c-1.5 0-2.5-1.04-2.5-2.55Z"/>
        <path fillRule="evenodd" d="M17.15 11.48h4.2a1.9 1.9 0 0 1 1.9 1.9v1.22a1.9 1.9 0 0 1-1.9 1.9h-4.2a1.9 1.9 0 0 1-1.9-1.9v-1.22a1.9 1.9 0 0 1 1.9-1.9ZM16.95 14a1 1 0 1 0 2 0 1 1 0 1 0-2 0Z"/>
      </>}
  </svg>;
}
