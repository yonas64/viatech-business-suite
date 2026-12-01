import { BrowserRouter, Routes, Route, useLocation } from "react-router";
import { useEffect } from "react";
import Navbar from "./components/viatech/Navbar";
import WhatsAppButton from "./components/viatech/WhatsAppButton";
import HomePage from "./pages/HomePage";
import AboutPage from "./pages/AboutPage";
import ProductsPage from "./pages/ProductsPage";
import ServicesPage from "./pages/ServicesPage";
import PortfolioPage from "./pages/PortfolioPage";
import MaterialsPage from "./pages/MaterialsPage";
import ContactPage from "./pages/ContactPage";
import LightBoxPage from "./pages/LightBoxPage";
import NeonLightPage from "./pages/NeonLightPage";
import ShadowLightPage from "./pages/ShadowLightPage";
import Footer from "./components/viatech/Footer";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
  return null;
}

function AppInner() {
  const { pathname } = useLocation();
  const siteUrl = "https://viatechadvertising.vercel.app";

  useEffect(() => {
    const metadata: Record<string, { title: string; description: string }> = {
      "/": {
        title: "Viatech Advertising | Custom Business Signage in Addis Ababa",
        description: "Design, fabrication, and installation of custom business signage in Addis Ababa, Ethiopia. Explore Viatech Advertising products and services.",
      },
      "/about": {
        title: "About Viatech Advertising | Signage Company in Addis Ababa",
        description: "Learn about Viatech Advertising, our signage workshop, equipment, and custom sign fabrication in Addis Ababa, Ethiopia.",
      },
      "/products": {
        title: "Custom Signage Products | Viatech Advertising Addis Ababa",
        description: "Explore light boxes, neon signs, shadow-light acrylic signs, mica sheets, and foam boards from Viatech Advertising in Addis Ababa.",
      },
      "/services": {
        title: "Sign Fabrication & Branding Services | Viatech Advertising",
        description: "CNC cutting, custom signage, shop-front branding, material supply, and sign installation in Addis Ababa, Ethiopia.",
      },
      "/portfolio": {
        title: "Signage Portfolio | Viatech Advertising",
        description: "See signage, light boxes, neon signs, and business branding projects by Viatech Advertising.",
      },
      "/materials": {
        title: "Mica Sheets & Foam Boards in Addis Ababa | Viatech Advertising",
        description: "Find mica (acrylic) sheets and foam boards in multiple thicknesses for signs, displays, and fabrication in Addis Ababa, Ethiopia.",
      },
      "/contact": {
        title: "Contact Viatech Advertising | Megenagna, Addis Ababa",
        description: "Contact Viatech Advertising for signage, mica sheets, foam boards, and fabrication services near Megenagna, Addis Ababa.",
      },
      "/light-box": {
        title: "Custom Light Box Signs in Addis Ababa | Viatech Advertising",
        description: "Custom illuminated single-sided, double-sided, and round light box signs for businesses in Addis Ababa.",
      },
      "/neon-light": {
        title: "Custom Neon Light Signs | Viatech Advertising Addis Ababa",
        description: "Custom indoor and outdoor neon-style business signs designed and fabricated by Viatech Advertising in Addis Ababa.",
      },
      "/shadow-light": {
        title: "Shadow Light Acrylic Signs | Viatech Advertising",
        description: "Premium backlit acrylic letters and shadow-light signage for offices and businesses in Addis Ababa, Ethiopia.",
      },
    };
    const page = metadata[pathname] ?? metadata["/"];
    document.title = page.title;
    let description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!description) {
      description = document.createElement("meta");
      description.name = "description";
      document.head.appendChild(description);
    }
    description.content = page.description;
    const socialTitle = document.querySelector<HTMLMetaElement>('meta[property="og:title"]');
    if (socialTitle) socialTitle.content = page.title;
    const socialDescription = document.querySelector<HTMLMetaElement>('meta[property="og:description"]');
    if (socialDescription) socialDescription.content = page.description;
    const pageUrl = `${siteUrl}${pathname}`;
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = pageUrl;
    const socialUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (socialUrl) socialUrl.content = pageUrl;
  }, [pathname]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <ScrollToTop />
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/portfolio" element={<PortfolioPage />} />
          <Route path="/materials" element={<MaterialsPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/light-box" element={<LightBoxPage />} />
          <Route path="/neon-light" element={<NeonLightPage />} />
          <Route path="/shadow-light" element={<ShadowLightPage />} />
          <Route path="*" element={<HomePage />} />
        </Routes>
      </main>
      <WhatsAppButton />
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppInner />
    </BrowserRouter>
  );
}
