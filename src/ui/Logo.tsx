// The app's logo (UX15): `public/logo.svg`, also the browser tab's icon. It
// always sits beside the app's name or the household's, so it has no text of its own.
export function Logo() {
  return <img className="logo" src={`${import.meta.env.BASE_URL}logo.svg`} alt="" />;
}
