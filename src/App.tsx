import { lazy, Suspense, useEffect, useRef } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Home from "./pages/Home";
import Templates from "./pages/Templates";
import Demo from "./pages/Demo";
import PublicInvite from "./pages/PublicInvite";
import { Contact, Privacy, Terms } from "./pages/Legal";
import SignIn from "./pages/SignIn";
import NotFound from "./pages/NotFound";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const Responses = lazy(() => import("./pages/Responses"));
const Editor = lazy(() => import("./pages/Editor"));
const NewInvite = lazy(() => import("./pages/NewInvite"));
const CustomDesign = lazy(() => import("./pages/CustomDesign"));
const MyDesigns = lazy(() => import("./pages/MyDesigns"));
const AdminDesigns = lazy(() => import("./pages/AdminDesigns"));

/** Scroll to top on navigation, or to the #anchor when the link carries one (e.g. /#pricing). */
function ScrollManager() {
  const { pathname, hash } = useLocation();
  const prev = useRef(pathname);
  useEffect(() => {
    const from = prev.current;
    prev.current = pathname;
    if (!hash) {
      // returning from a preview: the gallery restores its own scroll position
      if (pathname.startsWith("/templates") && sessionStorage.getItem("ei:gal-y")) return;
      // switching occasion tabs inside the gallery keeps your place
      const withinGallery = from !== pathname && from.startsWith("/templates") && pathname.startsWith("/templates");
      if (!withinGallery || window.scrollY < 200) window.scrollTo(0, 0);
      return;
    }
    let tries = 0;
    let timer = 0;
    const go = () => {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      else if (tries++ < 12) timer = window.setTimeout(go, 60);
    };
    go();
    return () => window.clearTimeout(timer);
  }, [pathname, hash]);
  return null;
}

/** Key for the route transition: gallery tabs share one key so filtering animates in place. */
function transitionKey(pathname: string) {
  if (pathname.startsWith("/templates")) return "/templates";
  return pathname;
}

export default function App() {
  const location = useLocation();
  const key = transitionKey(location.pathname);
  // guest-facing invites and the editor manage their own entrance; everything else cross-fades in
  const plain = location.pathname.startsWith("/i/") || location.pathname.startsWith("/edit/");
  return (
    <>
      <ScrollManager />
      {!plain && <div key={`bar-${key}`} className="route-bar no-print" aria-hidden />}
      <div key={key} className={plain ? undefined : "route-view"}>
        <Suspense fallback={<div className="page-loading" />}>
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/templates" element={<Templates />} />
            <Route path="/templates/:occasion" element={<Templates />} />
            <Route path="/demo/:id" element={<Demo />} />
            <Route path="/signin" element={<SignIn />} />
            <Route path="/new/:templateId" element={<NewInvite />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/dashboard/:id" element={<Responses />} />
            <Route path="/edit/:id" element={<Editor />} />
            <Route path="/custom-design" element={<CustomDesign />} />
            <Route path="/my-designs" element={<MyDesigns />} />
            <Route path="/my-designs/:id" element={<MyDesigns />} />
            <Route path="/admin/custom-designs" element={<AdminDesigns />} />
            <Route path="/admin/custom-designs/:id" element={<AdminDesigns />} />
            <Route path="/i/:slug" element={<PublicInvite />} />
            <Route path="/legal/terms" element={<Terms />} />
            <Route path="/legal/privacy" element={<Privacy />} />
            <Route path="/legal/refunds" element={<Navigate to="/legal/terms" replace />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </div>
    </>
  );
}
