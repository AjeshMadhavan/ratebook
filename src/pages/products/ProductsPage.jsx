import { useLanguage } from "../../language";
import React, { useState } from "react";

import { useProducts, emptyFilters } from "./useProducts";

import Header from "../../components/common/Header";
import PageHeading from "./PageHeading";
import ProductList from "./ProductList";
import Modal from "../../components/common/Modal";
import Editor from "./Editor";
import Details from "./Details";

import { signOut } from "../access/Access";
import { readProduct } from "../../backend/catalog";
export default function ProductsPage({ catalog }) {
  const { t, productName, categoryName } = useLanguage();
  const { listing, units, filters, setFilters, save: saveRecord, categories, cacheProduct } = useProducts(catalog);

  const [saving, setSaving] = useState(false);
  const [manage, setManage] = useState(false);

  const [resetKey, setResetKey] = useState(0);
  const [modal, setModal] = useState(null);

  function reset() {
    setResetKey((n) => n + 1);
    setFilters(emptyFilters);
  }
  function close() {
    setModal(null);
  }
  async function reloadProduct() {
    setSaving(true);
    try {
      const product = await readProduct(modal.product.id);
      cacheProduct(product);
      setModal({ edit: true, product });
    } catch {
      alert(t("loadError"));
    } finally {
      setSaving(false);
    }
  }
  async function save(fields) {
    if (saving) return;
    setSaving(true);
    try {
      await saveRecord(modal.product, fields);
      close();
    } catch (error) {
      if (error.code === "PT409") {
        setModal((current) => ({ ...current, conflict: true }));
      } else {
        alert(
          t(
            error.details === "invalid_quantity"
              ? "validQty"
              : error.details === "invalid_unit"
                ? "invalidUnit"
                : error.code === "PT422"
                  ? "categoryConflict"
                  : error.code === "PT404"
                    ? "missingProduct"
                    : catalog
                      ? "remoteSaveError"
                      : "saveError"
          )
        );
      }
    } finally {
      setSaving(false);
    }
  }
  return (
    <>
      <Header
        staff={catalog?.staff}
        onRefresh={listing.refresh}
        onLogout={() => signOut().catch(() => alert(t("logoutError")))}
        manage={manage}
        onNavigate={(value) => {
          setManage(value);
          reset();
        }}
      />
      <main className="wrap">
        <PageHeading
          manage={manage}
          disabled={!units.length}
          onAdd={() => setModal({ edit: true })}
        />
        <ProductList
          key={resetKey}
          {...{ listing, units, categories, manage, filters, reset }}
          onChange={setFilters}
          onSelect={(product) => setModal({ product, edit: manage })}
        />
      </main>
      {modal && (
        <Modal
          close={saving ? () => {} : close}
          subtitle={!modal.edit ? categoryName(modal.product.category) : null}
          title={modal.edit ? (modal.product ? t("edit") : t("add")) : productName(modal.product)}
        >
          {modal.edit ? (
            <Editor
              key={modal.product?.revision}
              conflict={modal.conflict}
              onReload={reloadProduct}
              saving={saving}
              product={modal.product}
              units={units}
              categories={categories}
              onSave={save}
              close={saving ? () => {} : close}
            />
          ) : (
            <Details product={modal.product} />
          )}
        </Modal>
      )}
    </>
  );
}
