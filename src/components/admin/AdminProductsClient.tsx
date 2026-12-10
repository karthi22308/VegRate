"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  Plus,
  Search,
  SquarePen,
  X,
} from "lucide-react";
import { formatINR, formatISTTimestamp } from "@/src/lib/prices";
import { DEFAULT_PRODUCT_IMAGE, getProductImageSrc } from "@/src/lib/productImages";
import type {
  CatalogDocumentV2,
  CatalogProductV2,
  ProductAvailability,
} from "@/src/types/v2";

interface AdminProductsClientProps {
  initialCatalog: CatalogDocumentV2;
}

interface ProductFormState {
  mode: "create" | "edit";
  id: string;
  name: string;
  tamilName: string;
  category: string;
  description: string;
  price: string;
  unit: string;
  minPrice: string;
  maxPrice: string;
  availability: ProductAvailability;
  isVisible: boolean;
  displayOrder: string;
  imageUrl: string;
}

const DEFAULT_CATEGORIES = [
  "Daily Vegetables",
  "Root Vegetables",
  "Leafy Vegetables",
  "Gourds",
  "Beans",
  "Fruits",
];

function emptyFormState(nextDisplayOrder: number): ProductFormState {
  return {
    mode: "create",
    id: "",
    name: "",
    tamilName: "",
    category: "Daily Vegetables",
    description: "",
    price: "",
    unit: "kg",
    minPrice: "",
    maxPrice: "",
    availability: "Available",
    isVisible: true,
    displayOrder: String(nextDisplayOrder),
    imageUrl: "",
  };
}

function productToFormState(product: CatalogProductV2): ProductFormState {
  return {
    mode: "edit",
    id: product.id,
    name: product.name,
    tamilName: product.tamilName || "",
    category: product.category,
    description: product.description || product.notes || "",
    price: String(product.price),
    unit: product.unit,
    minPrice: product.minPrice !== null ? String(product.minPrice) : "",
    maxPrice: product.maxPrice !== null ? String(product.maxPrice) : "",
    availability: product.availability,
    isVisible: product.isVisible,
    displayOrder: String(product.displayOrder),
    imageUrl: product.imageUrl,
  };
}

export function AdminProductsClient({
  initialCatalog,
}: AdminProductsClientProps) {
  const [catalog, setCatalog] = useState<CatalogDocumentV2>(initialCatalog);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [orderDrafts, setOrderDrafts] = useState<Record<string, string>>({});

  const [modalForm, setModalForm] = useState<ProductFormState | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [modalSaving, setModalSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const allCategories = useMemo(() => {
    return Array.from(
      new Set([...DEFAULT_CATEGORIES, ...catalog.categories])
    );
  }, [catalog.categories]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalog.products.filter((p) => {
      if (categoryFilter !== "ALL" && p.category !== categoryFilter) {
        return false;
      }
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [catalog.products, searchQuery, categoryFilter]);

  const showToast = (msg: string) => {
    setErrorMessage(null);
    setStatusMessage(msg);
  };

  const patchProduct = async (
    productId: string,
    patch: Record<string, unknown>,
    successMsg: string
  ) => {
    setSavingId(productId);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetch(
        `/api/admin/products/${encodeURIComponent(productId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        }
      );
      const data = (await res.json().catch(() => null)) as {
        catalog?: CatalogDocumentV2;
        error?: string;
      } | null;

      if (!res.ok || !data?.catalog) {
        setErrorMessage(data?.error || "Failed to update product.");
        return;
      }
      setCatalog(data.catalog);
      showToast(successMsg);
    } catch {
      setErrorMessage("Network error while saving product update.");
    } finally {
      setSavingId(null);
    }
  };

  const handleImageUpload = async (file: File) => {
    if (!modalForm) return;
    setUploadingImage(true);
    setModalError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      if (modalForm.id.trim()) {
        fd.append("productId", modalForm.id.trim());
      } else if (modalForm.name.trim()) {
        fd.append("productId", modalForm.name.trim());
      }

      const res = await fetch("/api/admin/upload-image", {
        method: "POST",
        body: fd,
      });
      const data = (await res.json().catch(() => null)) as {
        imageUrl?: string;
        error?: string;
      } | null;

      if (!res.ok || !data?.imageUrl) {
        setModalError(data?.error || "Image upload failed.");
        return;
      }
      setModalForm((prev) =>
        prev ? { ...prev, imageUrl: data.imageUrl! } : prev
      );
    } catch {
      setModalError("Network error while uploading image.");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleModalSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!modalForm) return;
    setModalError(null);

    const priceNum = Number(modalForm.price);
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setModalError("Wholesale price must be a valid positive number.");
      return;
    }

    const displayOrderNum = Number(modalForm.displayOrder || 0);
    if (!Number.isInteger(displayOrderNum) || displayOrderNum < 0) {
      setModalError("Display order must be a whole number >= 0.");
      return;
    }

    const payload: Record<string, unknown> = {
      ...(modalForm.id.trim() ? { id: modalForm.id.trim().toUpperCase() } : {}),
      name: modalForm.name.trim(),
      tamilName: modalForm.tamilName.trim() || null,
      category: modalForm.category.trim(),
      description: modalForm.description.trim(),
      price: priceNum,
      unit: modalForm.unit.trim().toLowerCase(),
      minPrice: modalForm.minPrice.trim() ? Number(modalForm.minPrice) : null,
      maxPrice: modalForm.maxPrice.trim() ? Number(modalForm.maxPrice) : null,
      availability: modalForm.availability,
      isVisible: modalForm.isVisible,
      displayOrder: displayOrderNum,
      ...(modalForm.imageUrl.trim() ? { imageUrl: modalForm.imageUrl.trim() } : {}),
    };

    setModalSaving(true);
    try {
      const isCreate = modalForm.mode === "create";
      const url = isCreate
        ? "/api/admin/products"
        : `/api/admin/products/${encodeURIComponent(modalForm.id)}`;
      const method = isCreate ? "POST" : "PATCH";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => null)) as {
        product?: CatalogProductV2;
        catalog?: CatalogDocumentV2;
        error?: string;
      } | null;

      if (!res.ok || !data?.catalog) {
        setModalError(data?.error || "Unable to save product.");
        return;
      }

      setCatalog(data.catalog);
      setModalForm(null);
      showToast(
        isCreate
          ? `Added '${data.product?.name}' to live catalogue.`
          : `Saved changes for '${data.product?.name}'.`
      );
    } catch {
      setModalError("Network error while saving product.");
    } finally {
      setModalSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-xl border border-[#DDE6DF] bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#28382E] dark:bg-[#16201A]">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#68736B]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, ID, category..."
              className="min-h-[40px] w-full rounded-md border border-[#CBD8CF] bg-white pl-9 pr-3 text-sm text-[#202B24] focus:border-[#16834A] focus:outline-none dark:border-[#2C3F33] dark:bg-[#0F1612] dark:text-[#ECF2EE]"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter products by category"
            className="min-h-[40px] rounded-md border border-[#CBD8CF] bg-white px-3 text-sm text-[#202B24] focus:border-[#16834A] focus:outline-none dark:border-[#2C3F33] dark:bg-[#0F1612] dark:text-[#ECF2EE]"
          >
            <option value="ALL">All Categories ({catalog.totalProducts})</option>
            {catalog.categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => {
            const nextOrder =
              catalog.products.reduce(
                (max, p) => Math.max(max, p.displayOrder),
                0
              ) + 1;
            setModalError(null);
            setModalForm(emptyFormState(nextOrder));
          }}
          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-md bg-[#16834A] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#105C37]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add New Vegetable
        </button>
      </div>

      {statusMessage ? (
        <div
          role="status"
          className="flex items-center justify-between rounded-lg border border-[#16834A]/40 bg-[#EAF6EE] px-4 py-3 text-sm text-[#105C37] dark:border-[#28513A] dark:bg-[#1B3325] dark:text-[#6EE7A0]"
        >
          <span className="flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
            {statusMessage}
          </span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-xs font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {errorMessage ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-xl border border-[#DDE6DF] bg-white shadow-2xs dark:border-[#28382E] dark:bg-[#16201A]">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#DDE6DF] text-left text-sm dark:divide-[#28382E]">
            <thead className="bg-[#F8FAF8] text-xs uppercase text-[#68736B] dark:bg-[#1D2A22] dark:text-[#A1B0A6]">
              <tr>
                <th className="px-4 py-3 font-semibold">Order</th>
                <th className="px-4 py-3 font-semibold">Product</th>
                <th className="px-4 py-3 font-semibold">Wholesale Price</th>
                <th className="px-4 py-3 font-semibold">Availability</th>
                <th className="px-4 py-3 font-semibold">Visibility</th>
                <th className="px-4 py-3 font-semibold">Last Updated</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2EE] dark:divide-[#243229]">
              {filteredProducts.map((product) => {
                const isSaving = savingId === product.id;
                const draftPrice = priceDrafts[product.id] ?? String(product.price);
                const draftOrder =
                  orderDrafts[product.id] ?? String(product.displayOrder);
                const priceChanged =
                  draftPrice !== String(product.price) && Number(draftPrice) > 0;
                const orderChanged =
                  draftOrder !== String(product.displayOrder) &&
                  Number.isInteger(Number(draftOrder));

                return (
                  <tr
                    key={product.id}
                    className="hover:bg-[#F8FAF8]/80 dark:hover:bg-[#1D2A22]/50"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={0}
                          value={draftOrder}
                          onChange={(e) =>
                            setOrderDrafts((prev) => ({
                              ...prev,
                              [product.id]: e.target.value,
                            }))
                          }
                          aria-label={`Display order for ${product.name}`}
                          className="h-8 w-16 rounded border border-[#CBD8CF] bg-white px-2 text-xs tabular-nums dark:border-[#2C3F33] dark:bg-[#0F1612]"
                        />
                        {orderChanged ? (
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => {
                              patchProduct(
                                product.id,
                                { displayOrder: Number(draftOrder) },
                                `Updated display order for ${product.name}.`
                              );
                              setOrderDrafts((prev) => {
                                const next = { ...prev };
                                delete next[product.id];
                                return next;
                              });
                            }}
                            className="rounded bg-[#16834A] px-2 py-1 text-[11px] font-semibold text-white"
                          >
                            Save
                          </button>
                        ) : null}
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={getProductImageSrc(
                            product.id,
                            product.category,
                            product.imageUrl
                          )}
                          alt={product.name}
                          onError={(e) => {
                            e.currentTarget.src = DEFAULT_PRODUCT_IMAGE;
                          }}
                          className="h-11 w-14 shrink-0 rounded border border-[#DDE6DF] object-cover dark:border-[#28382E]"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-[#68736B] dark:text-[#A1B0A6]">
                              {product.id}
                            </span>
                            <span className="rounded bg-[#F8FAF8] px-1.5 py-0.5 text-[11px] font-medium text-[#105C37] ring-1 ring-[#DDE6DF] dark:bg-[#0F1612] dark:text-[#6EE7A0] dark:ring-[#28382E]">
                              {product.category}
                            </span>
                          </div>
                          <p className="font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                            {product.name}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs text-[#68736B]">&#8377;</span>
                        <input
                          type="number"
                          step="0.5"
                          min="0.5"
                          value={draftPrice}
                          onChange={(e) =>
                            setPriceDrafts((prev) => ({
                              ...prev,
                              [product.id]: e.target.value,
                            }))
                          }
                          aria-label={`Price for ${product.name}`}
                          className="h-8 w-20 rounded border border-[#CBD8CF] bg-white px-2 text-sm font-semibold tabular-nums dark:border-[#2C3F33] dark:bg-[#0F1612]"
                        />
                        <span className="text-xs text-[#68736B]">
                          /{product.unit}
                        </span>
                        {priceChanged ? (
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => {
                              patchProduct(
                                product.id,
                                { price: Number(draftPrice) },
                                `Updated price of ${product.name} to ${formatINR(Number(draftPrice))}/${product.unit}.`
                              );
                              setPriceDrafts((prev) => {
                                const next = { ...prev };
                                delete next[product.id];
                                return next;
                              });
                            }}
                            className="rounded bg-[#16834A] px-2 py-1 text-[11px] font-semibold text-white"
                          >
                            Save
                          </button>
                        ) : null}
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => {
                          const nextAvail: ProductAvailability =
                            product.availability === "Available"
                              ? "Unavailable"
                              : "Available";
                          patchProduct(
                            product.id,
                            { availability: nextAvail },
                            `${product.name} marked as ${nextAvail}.`
                          );
                        }}
                        className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                          product.availability === "Available"
                            ? "bg-[#EAF6EE] text-[#105C37] hover:bg-[#D5ECDD] dark:bg-[#1B3325] dark:text-[#6EE7A0]"
                            : "bg-zinc-200 text-zinc-700 hover:bg-zinc-300 dark:bg-zinc-800 dark:text-zinc-300"
                        }`}
                      >
                        {product.availability}
                      </button>
                    </td>

                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() =>
                          patchProduct(
                            product.id,
                            { isVisible: !product.isVisible },
                            `${product.name} ${
                              !product.isVisible ? "published to" : "hidden from"
                            } storefront.`
                          )
                        }
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                          product.isVisible
                            ? "border border-[#CBE3D3] bg-white text-[#105C37] dark:border-[#28513A] dark:bg-[#0F1612] dark:text-[#6EE7A0]"
                            : "border border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
                        }`}
                      >
                        {product.isVisible ? (
                          <>
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            Visible
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                            Hidden
                          </>
                        )}
                      </button>
                    </td>

                    <td className="px-4 py-3 text-xs text-[#68736B] dark:text-[#A1B0A6]">
                      {formatISTTimestamp(product.updatedAt)}
                    </td>

                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setModalError(null);
                          setModalForm(productToFormState(product));
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-[#CBD8CF] bg-white px-3 py-1.5 text-xs font-semibold text-[#202B24] hover:bg-[#EAF6EE] hover:text-[#105C37] dark:border-[#28382E] dark:bg-[#0F1612] dark:text-[#ECF2EE]"
                      >
                        <SquarePen className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {modalForm ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-modal-title"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#DDE6DF] bg-white p-6 shadow-xl dark:border-[#28382E] dark:bg-[#16201A]">
            <div className="flex items-center justify-between border-b border-[#DDE6DF] pb-4 dark:border-[#28382E]">
              <h2
                id="product-modal-title"
                className="text-lg font-bold text-[#202B24] dark:text-[#ECF2EE]"
              >
                {modalForm.mode === "create"
                  ? "Add New Vegetable Product"
                  : `Edit Product (${modalForm.id})`}
              </h2>
              <button
                type="button"
                onClick={() => setModalForm(null)}
                aria-label="Close modal"
                className="rounded-md p-1.5 text-[#68736B] hover:bg-[#EAF6EE]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {modalError ? (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-md border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{modalError}</span>
              </div>
            ) : null}

            <form onSubmit={handleModalSubmit} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#68736B] dark:text-[#A1B0A6]">
                    Product ID {modalForm.mode === "create" ? "(Optional auto)" : ""}
                  </label>
                  <input
                    type="text"
                    disabled={modalForm.mode === "edit"}
                    value={modalForm.id}
                    onChange={(e) =>
                      setModalForm({ ...modalForm, id: e.target.value.toUpperCase() })
                    }
                    placeholder="Auto-generated e.g. VR-021"
                    className="mt-1 min-h-[42px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 font-mono text-sm uppercase disabled:bg-zinc-100 dark:border-[#2C3F33] dark:bg-[#0F1612] dark:disabled:bg-zinc-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#68736B] dark:text-[#A1B0A6]">
                    Tamil Product Name
                  </label>
                  <input
                    type="text"
                    value={modalForm.tamilName}
                    onChange={(e) =>
                      setModalForm({ ...modalForm, tamilName: e.target.value })
                    }
                    placeholder="e.g., முருங்கைக்காய்"
                    className="mt-1 min-h-[42px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm dark:border-[#2C3F33] dark:bg-[#0F1612]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#68736B] dark:text-[#A1B0A6]">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={modalForm.name}
                    onChange={(e) =>
                      setModalForm({ ...modalForm, name: e.target.value })
                    }
                    placeholder="e.g., Drumstick (Murungakkai)"
                    className="mt-1 min-h-[42px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm dark:border-[#2C3F33] dark:bg-[#0F1612]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#68736B] dark:text-[#A1B0A6]">
                    Category *
                  </label>
                  <input
                    type="text"
                    list="vegrate-categories"
                    required
                    value={modalForm.category}
                    onChange={(e) =>
                      setModalForm({ ...modalForm, category: e.target.value })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm dark:border-[#2C3F33] dark:bg-[#0F1612]"
                  />
                  <datalist id="vegrate-categories">
                    {allCategories.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#68736B] dark:text-[#A1B0A6]">
                      Wholesale Price (&#8377;) *
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      required
                      value={modalForm.price}
                      onChange={(e) =>
                        setModalForm({ ...modalForm, price: e.target.value })
                      }
                      className="mt-1 min-h-[42px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm font-semibold tabular-nums dark:border-[#2C3F33] dark:bg-[#0F1612]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#68736B] dark:text-[#A1B0A6]">
                      Unit *
                    </label>
                    <select
                      value={modalForm.unit}
                      onChange={(e) =>
                        setModalForm({ ...modalForm, unit: e.target.value })
                      }
                      className="mt-1 min-h-[42px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm dark:border-[#2C3F33] dark:bg-[#0F1612]"
                    >
                      <option value="kg">kg</option>
                      <option value="bunch">bunch</option>
                      <option value="piece">piece</option>
                      <option value="box">box</option>
                      <option value="crate">crate</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#68736B] dark:text-[#A1B0A6]">
                    Min Range Price (Optional)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    value={modalForm.minPrice}
                    onChange={(e) =>
                      setModalForm({ ...modalForm, minPrice: e.target.value })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm tabular-nums dark:border-[#2C3F33] dark:bg-[#0F1612]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#68736B] dark:text-[#A1B0A6]">
                    Max Range Price (Optional)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    value={modalForm.maxPrice}
                    onChange={(e) =>
                      setModalForm({ ...modalForm, maxPrice: e.target.value })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm tabular-nums dark:border-[#2C3F33] dark:bg-[#0F1612]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#68736B] dark:text-[#A1B0A6]">
                    Availability
                  </label>
                  <select
                    value={modalForm.availability}
                    onChange={(e) =>
                      setModalForm({
                        ...modalForm,
                        availability: e.target.value as ProductAvailability,
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm dark:border-[#2C3F33] dark:bg-[#0F1612]"
                  >
                    <option value="Available">Available</option>
                    <option value="Unavailable">Unavailable</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#68736B] dark:text-[#A1B0A6]">
                      Display Order
                    </label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={modalForm.displayOrder}
                      onChange={(e) =>
                        setModalForm({ ...modalForm, displayOrder: e.target.value })
                      }
                      className="mt-1 min-h-[42px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm tabular-nums dark:border-[#2C3F33] dark:bg-[#0F1612]"
                    />
                  </div>
                  <div className="flex items-end pb-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium">
                      <input
                        type="checkbox"
                        checked={modalForm.isVisible}
                        onChange={(e) =>
                          setModalForm({
                            ...modalForm,
                            isVisible: e.target.checked,
                          })
                        }
                        className="h-4 w-4 accent-[#16834A]"
                      />
                      Visible on store
                    </label>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#68736B] dark:text-[#A1B0A6]">
                  Description / Grade Notes
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={modalForm.description}
                  onChange={(e) =>
                    setModalForm({ ...modalForm, description: e.target.value })
                  }
                  placeholder="Grade A, washed medium, farm fresh morning lot..."
                  className="mt-1 w-full rounded-md border border-[#CBD8CF] bg-white px-3 py-2 text-sm dark:border-[#2C3F33] dark:bg-[#0F1612]"
                />
              </div>

              <div className="rounded-lg border border-[#DDE6DF] bg-[#F8FAF8] p-4 dark:border-[#28382E] dark:bg-[#0F1612]">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#68736B] dark:text-[#A1B0A6]">
                  Product Image (Stored in Azure Blob Storage)
                </p>
                <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={
                      modalForm.imageUrl ||
                      getProductImageSrc(
                        modalForm.id || "VR-001",
                        modalForm.category
                      )
                    }
                    alt="Product preview"
                    onError={(e) => {
                      e.currentTarget.src = DEFAULT_PRODUCT_IMAGE;
                    }}
                    className="h-20 w-28 shrink-0 rounded-md border border-[#DDE6DF] object-cover dark:border-[#28382E]"
                  />

                  <div className="flex-1 space-y-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#16834A] bg-white px-3.5 py-2 text-xs font-semibold text-[#105C37] hover:bg-[#EAF6EE] dark:bg-[#16201A] dark:text-[#6EE7A0]">
                      {uploadingImage ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <ImagePlus className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>
                        {uploadingImage
                          ? "Uploading to Blob Storage..."
                          : "Upload JPG / PNG / WebP (Max 5 MB)"}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        disabled={uploadingImage}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleImageUpload(file);
                        }}
                      />
                    </label>
                    <input
                      type="text"
                      value={modalForm.imageUrl}
                      onChange={(e) =>
                        setModalForm({ ...modalForm, imageUrl: e.target.value })
                      }
                      placeholder="/api/images/product-images/... or /images/products/..."
                      className="w-full rounded border border-[#CBD8CF] bg-white px-2.5 py-1.5 font-mono text-xs dark:border-[#2C3F33] dark:bg-[#16201A]"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-[#DDE6DF] pt-4 dark:border-[#28382E]">
                <button
                  type="button"
                  onClick={() => setModalForm(null)}
                  className="min-h-[42px] rounded-md border border-[#CBD8CF] px-4 text-sm font-semibold text-[#202B24] hover:bg-[#F8FAF8] dark:border-[#28382E] dark:text-[#ECF2EE]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={modalSaving || uploadingImage}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[#16834A] px-5 text-sm font-semibold text-white hover:bg-[#105C37] disabled:opacity-60"
                >
                  {modalSaving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Saving...
                    </>
                  ) : (
                    "Save Product"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
