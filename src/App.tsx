import { lazy, Suspense, useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Home from "./pages/Home";
import Templates from "./pages/Templates";
import Demo from "./pages/Demo";
import PublicInvite from "./pages/PublicInvite";
import { Contact, Privacy, Refunds, Terms } from "./pages/Legal";
import SignIn from "./pages/SignIn";
import NotFound from "./pages/NotFound";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const Responses = lazy(() => import("./pages/Responses"));
const Editor = lazy(() => import("./pages/Editor"));
const NewInvite = lazy(() => import("./pages/NewInvite"));

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollTop />
      <Suspense fallback={<div className="page-loading" />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/templates" element={<Templates />} />
          <Route path="/templates/:occasion" element={<Templates />} />
          <Route path="/demo/:id" element={<Demo />} />
          <Route path="/signin" element={<SignIn />} />
          <Route path="/new/:templateId" element={<NewInvite />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/dashboard/:id" element={<Responses />} />
          <Route path="/edit/:id" element={<Editor />} />
          <Route path="/i/:slug" element={<PublicInvite />} />
          <Route path="/legal/terms" element={<Terms />} />
          <Route path="/legal/privacy" element={<Privacy />} />
          <Route path="/legal/refunds" element={<Refunds />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </>
  );
}
