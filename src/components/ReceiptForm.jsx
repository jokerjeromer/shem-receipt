import { useState, useMemo } from "react";
import { collection, addDoc } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { generateReceiptNumber, isValidIMEI, phoneCatalog, downloadReceiptPdf } from "../lib/receiptUtils";
import "./ReceiptForm.css";

const brands = Object.keys(phoneCatalog);

export default function ReceiptForm() {
  const { userProfile } = useAuth();
  const [customer, setCustomer] = useState({ name: "", phone: "", idNumber: "" });
  const [device, setDevice] = useState({ brand: "", model: "", imei: "" });
  const [price, setPrice] = useState("");
  const [imeiError, setImeiError] = useState("");
  const [saved, setSaved] = useState(false);
  const [savedReceiptNumber, setSavedReceiptNumber] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [receiptKey, setReceiptKey] = useState(0);

  const receiptNumber = useMemo(() => generateReceiptNumber(), [receiptKey]);
  const date = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const models = device.brand ? phoneCatalog[device.brand] || [] : [];
  const imeiValid = isValidIMEI(device.imei);

  const hasAgentName = Boolean(userProfile?.name);
  const canSubmit =
    hasAgentName &&
    customer.name.trim() &&
    customer.phone.trim() &&
    customer.idNumber.trim() &&
    device.brand &&
    device.model &&
    imeiValid &&
    price !== "" &&
    !isNaN(Number(price)) &&
    Number(price) >= 0;

  function handleImeiChange(e) {
    const v = e.target.value.replace(/\D/g, "").slice(0, 15);
    setDevice((d) => ({ ...d, imei: v }));
    if (v.length > 0 && v.length !== 15) setImeiError("IMEI must be exactly 15 digits");
    else setImeiError("");
  }

  async function handleGenerateAndSave(e) {
    e.preventDefault();
    setSaveError("");
    if (!canSubmit) return;
    setSaving(true);
    try {
      await addDoc(collection(db, "receipts"), {
        receiptNumber,
        date,
        agentName: userProfile.name,
        customer: {
          name: customer.name.trim(),
          phone: customer.phone.trim(),
          idNumber: customer.idNumber.trim(),
        },
        device: {
          brand: device.brand,
          model: device.model,
          imei: device.imei,
        },
        payment: { price: Number(price) },
      });
      setSaved(true);
      setSavedReceiptNumber(receiptNumber);
    } catch (err) {
      console.error(err);
      setSaveError(err.message || "Failed to save receipt. Check Firestore rules or connection.");
    } finally {
      setSaving(false);
    }
  }

  function handleNewReceipt() {
    setCustomer({ name: "", phone: "", idNumber: "" });
    setDevice({ brand: "", model: "", imei: "" });
    setPrice("");
    setImeiError("");
    setSaveError("");
    setSaved(false);
    setSavedReceiptNumber("");
    setReceiptKey((k) => k + 1);
  }

  const agentName = userProfile?.name || "—";

  return (
    <div className="receipt-page">
      <header className="receipt-header">
        <h1>Receipt Generator</h1>
        <p className="receipt-agent">Agent: {agentName}</p>
      </header>

      {!hasAgentName && (
        <div className="receipt-banner receipt-banner-error">
          Agent name not set. Ask admin to add your name in Firestore (users collection).
        </div>
      )}

      <form onSubmit={handleGenerateAndSave} className="receipt-form">
        {/* Customer — Light Blue */}
        <section className="section section-customer">
          <h2>Customer Information</h2>
          <div className="fields">
            <label>
              Client Name
              <input
                value={customer.name}
                onChange={(e) => setCustomer((c) => ({ ...c, name: e.target.value }))}
                placeholder="Full name"
              />
            </label>
            <label>
              Phone Number
              <input
                value={customer.phone}
                onChange={(e) => setCustomer((c) => ({ ...c, phone: e.target.value }))}
                placeholder="0712345678"
              />
            </label>
            <label>
              ID Number
              <input
                value={customer.idNumber}
                onChange={(e) => setCustomer((c) => ({ ...c, idNumber: e.target.value }))}
                placeholder="12345678"
              />
            </label>
          </div>
        </section>

        {/* Device — Light Green */}
        <section className="section section-device">
          <h2>Device Information</h2>
          <div className="fields">
            <label>
              Agent Name
              <input value={agentName} readOnly disabled className="readonly" />
            </label>
            <label>
              Phone Brand
              <select
                value={device.brand}
                onChange={(e) => setDevice((d) => ({ ...d, brand: e.target.value, model: "" }))}
              >
                <option value="">Select brand</option>
                {brands.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </label>
            <label>
              Phone Model
              <select
                value={device.model}
                onChange={(e) => setDevice((d) => ({ ...d, model: e.target.value }))}
                disabled={!device.brand}
              >
                <option value="">Select model</option>
                {models.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </label>
            <label>
              IMEI (15 digits)
              <input
                value={device.imei}
                onChange={handleImeiChange}
                placeholder="356789012345678"
                maxLength={15}
                className={device.imei && !imeiValid ? "input-error" : ""}
              />
              {imeiError && <span className="field-error">{imeiError}</span>}
            </label>
          </div>
        </section>

        {/* Payment — Light Orange */}
        <section className="section section-payment">
          <h2>Payment Information</h2>
          <div className="fields">
            <label>
              Receipt Number
              <input value={receiptNumber} readOnly disabled className="readonly" />
            </label>
            <label>
              Date
              <input value={date} readOnly disabled className="readonly" />
            </label>
            <label>
              Price (KES)
              <input
                type="number"
                min="0"
                step="1"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="35000"
              />
            </label>
          </div>
        </section>

        {saveError && (
          <div className="section section-error">
            <span className="error-icon">✕</span> {saveError}
          </div>
        )}

        {saved && (
          <div className="section section-completed">
            <span className="checkmark">✓</span> Receipt <strong>{savedReceiptNumber}</strong> saved successfully.
            <div className="receipt-download-actions">
              <button
                type="button"
                onClick={() => downloadReceiptPdf({
                  receiptNumber: savedReceiptNumber,
                  date,
                  agentName: userProfile?.name,
                  customer: { name: customer.name, phone: customer.phone, idNumber: customer.idNumber },
                  device: { brand: device.brand, model: device.model, imei: device.imei },
                  payment: { price: Number(price) },
                })}
                className="btn-download-pdf"
              >
                Download PDF
              </button>
            </div>
          </div>
        )}

        <div className="form-actions">
          <button type="submit" disabled={!canSubmit || saving} className="btn-primary">
            {saving ? "Saving…" : "Generate & Save Receipt"}
          </button>
          <button type="button" onClick={handleNewReceipt} className="btn-secondary">
            Create New Receipt
          </button>
        </div>
      </form>
    </div>
  );
}
