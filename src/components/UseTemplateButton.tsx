import { useNavigate } from "react-router-dom";
import { signIn, useMe } from "@/lib/api";

export default function UseTemplateButton({ templateId, label = "Use this template", className = "btn btn-sm" }: { templateId: string; label?: string; className?: string }) {
  const { me } = useMe();
  const nav = useNavigate();
  return (
    <button className={className} onClick={() => (me?.user ? nav(`/new/${templateId}`) : signIn(`/new/${templateId}`))}>
      {label}
    </button>
  );
}
