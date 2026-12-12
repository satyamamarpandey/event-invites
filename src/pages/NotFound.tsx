import { Link } from "react-router-dom";
import { BrandMark } from "@/components/site/icons";

export default function NotFound() {
  return (
    <main className="notfound">
      <span className="notfound-mark"><BrandMark size={40} /></span>
      <p className="notfound-num" aria-hidden>404</p>
      <h1>This page slipped out <em>of the envelope</em></h1>
      <p className="muted">The link may be mistyped, or the invitation was removed by its host.</p>
      <div className="cta">
        <Link className="btn" to="/">Go home</Link>
        <Link className="btn btn-ghost" to="/templates">Browse designs</Link>
      </div>
    </main>
  );
}
