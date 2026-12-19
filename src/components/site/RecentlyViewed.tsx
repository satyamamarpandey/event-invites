import { Link } from "react-router-dom";
import TemplateThumb from "@/components/TemplateThumb";
import { getTemplate } from "@/templates/registry";
import { clearRecent, useRecent } from "@/lib/recent";

/** Compact strip of previously previewed designs. Renders nothing when there is no history. */
export default function RecentlyViewed({ onOpen }: { onOpen?: () => void }) {
  const ids = useRecent();
  const list = ids.map(getTemplate).filter((t): t is NonNullable<typeof t> => !!t);
  if (!list.length) return null;
  return (
    <section className="rv-strip" aria-label="Recently viewed">
      <div className="rv-head"><h2>Recently viewed</h2><button type="button" className="link-btn" onClick={clearRecent}>Clear History</button></div>
      <div className="rv-row">
        {list.map((t) => (
          <Link key={t.id} to={`/demo/${t.id}`} className="rv-item" onClick={onOpen}>
            <span className="rv-thumb"><TemplateThumb t={t} /></span>
            <span className="rv-name">{t.name}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
