import "./menu64.css";

type MenuItem = "finance" | "assessments-overview" | "workouts-overview";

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
  return <svg {...common} width="21" height="21" viewBox="0 0 24 24">
    <g fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round">
      <path d="M2 11.5a10 10 0 0 1 17.8-5.8M22 12.5a10 10 0 0 1-17.8 5.8"/>
      <path d="M12 5.9v12.2M15 8.9c-1.7-2.3-6.1-1.6-6.1.9 0 3.3 6.2 1 6.2 4.4 0 2.5-4.4 3.3-6.3.8"/>
    </g>
    <path stroke="currentColor" strokeLinejoin="round" d="m21 4-.2 4-3.7-1.7ZM3 20l.2-4 3.7 1.7Z"/>
  </svg>;
}
