import React from "react";
import { createRoot } from "react-dom/client";
import "./styles/base.css";
import { LanguageProvider } from "./language";
import Access from "./pages/access/Access";
import ProductsPage from "./pages/products/ProductsPage";
createRoot(document.getElementById("root")).render(
  <LanguageProvider>
    <Access>
      {(catalog) => (
        <ProductsPage
          key={catalog?.user}
          catalog={catalog}
        />
      )}
    </Access>
  </LanguageProvider>
);
