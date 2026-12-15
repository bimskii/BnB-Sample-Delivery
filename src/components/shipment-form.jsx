'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, Save, RotateCcw, ArrowLeft, AlertTriangle } from 'lucide-react';
import { api } from '@/lib/client';
import { todayYMD } from '@/lib/format';
import { itemTypeLabel } from '@/lib/utils';
import { Button, Card, Field, Input, Select, Textarea, Label } from './ui';
import SearchableSelect from './searchable-select';
import CustomerFormModal from './customer-form-modal';
import { useToast, useConfirm } from './providers';
import { useUser } from './shell';

const collapse = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

let itemSeq = 0;

/**
 * Form input/edit pengiriman sampel.
 * mode 'create' | 'edit'; initial = data shipment untuk mode edit.
 */
export default function ShipmentForm({ mode = 'create', initial = null }) {
  const user = useUser();
  const toast = useToast();
  const confirm = useConfirm();
  const router = useRouter();
  const isAdmin = user?.role === 'ADMIN';

  const [nextNumber, setNextNumber] = useState('...');
  const [shipmentDate, setShipmentDate] = useState(todayYMD());
  const [senderId, setSenderId] = useState('');
  const [senders, setSenders] = useState([]);
  const [customer, setCustomer] = useState(null); // {id, label, sub(master address), phone}
  const [address, setAddress] = useState('');
  const [originalAddress, setOriginalAddress] = useState(null); // alamat master saat customer dipilih
  const [addressMode, setAddressMode] = useState('transaction');
  const [phone, setPhone] = useState('');
  const [originalPhone, setOriginalPhone] = useState(null); // no. telepon master saat customer dipilih
  const [phoneMode, setPhoneMode] = useState('transaction');
  const [courier, setCourier] = useState('');
  const [courierService, setCourierService] = useState('');
  const [fadilResi, setFadilResi] = useState('');
  const [recipient, setRecipient] = useState('');
  const [itemType, setItemType] = useState('');
  const [itemTypeOther, setItemTypeOther] = useState('');
  const [items, setItems] = useState([{ key: ++itemSeq, value: '' }]);
  const [errors, setErrors] = useState({});
  const [showPreview, setShowPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [addModal, setAddModal] = useState(false);
  const [addPrefill, setAddPrefill] = useState('');

  // Prefill untuk mode edit
  useEffect(() => {
    if (mode === 'edit' && initial) {
      setShipmentDate(String(initial.shipmentDate).slice(0, 10));
      setSenderId(String(initial.userId));
      setCustomer({
        id: initial.customerId,
        label: initial.customer?.customerName || initial.customerNameSnapshot,
        sub: initial.customer?.address || '',
      });
      setAddress(initial.addressSnapshot);
      setOriginalAddress(initial.customer?.address ?? null);
      setPhone(initial.phoneSnapshot ?? initial.customer?.phoneNumber ?? '');
      setOriginalPhone(initial.customer?.phoneNumber ?? null);
      setCourier(initial.courier);
      setCourierService(initial.courierService || '');
      setFadilResi(initial.fadilResiNumber || '');
      setRecipient(initial.recipientName);
      setItemType(initial.itemType || '');
      setItemTypeOther(initial.itemTypeOther || '');
      setItems(
        (initial.items || []).map((it) => ({ key: ++itemSeq, value: it.itemName }))
      );
    }
  }, [mode, initial]);

  // Daftar pengirim (Admin memilih atas nama user lain)
  useEffect(() => {
    api('/api/users/options')
      .then((r) => setSenders(r.data))
      .catch(() => {});
  }, []);

  // Default pengirim = user yang login
  useEffect(() => {
    if (!senderId && user) setSenderId(String(user.id));
  }, [user, senderId]);

  // Pratinjau nomor transaksi
  useEffect(() => {
    if (mode !== 'create') return;
    let alive = true;
    api(`/api/shipments/next-number?date=${shipmentDate}`)
      .then((r) => alive && setNextNumber(r.number))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [shipmentDate, mode]);

  // Opsi customer untuk autocomplete
  const customerFetcher = useMemo(
    () => async (term) => {
      const r = await api(`/api/customers?mode=lookup&search=${encodeURIComponent(term || '')}`);
      return r.data.map((c) => ({ id: c.id, label: c.customerName, sub: c.address || '', phone: c.phoneNumber || '' }));
    },
    []
  );

  const addressChanged =
    originalAddress !== null && collapse(address) !== collapse(originalAddress);
  const phoneChanged =
    originalPhone !== null && collapse(phone) !== collapse(originalPhone);

  function handleSelectCustomer(opt) {
    setCustomer(opt);
    const masterAddr = opt?.sub || '';
    setAddress(masterAddr);
    setOriginalAddress(opt ? masterAddr : null);
    setAddressMode('transaction');
    const masterPhone = opt?.phone || '';
    setPhone(masterPhone);
    setOriginalPhone(opt ? masterPhone : null);
    setPhoneMode('transaction');
    setErrors((e) => ({ ...e, customerId: undefined, address: undefined, phoneNumber: undefined }));
  }

  function handleAddItem() {
    setItems((arr) => [...arr, { key: ++itemSeq, value: '' }]);
  }

  function handleRemoveItem(key) {
    setItems((arr) => (arr.length > 1 ? arr.filter((it) => it.key !== key) : arr));
  }

  function validate() {
    const errs = {};
    if (!shipmentDate) errs.shipmentDate = 'Tanggal pengiriman wajib diisi.';
    if (!customer) errs.customerId = 'Customer wajib dipilih.';
    if (!collapse(address)) errs.address = 'Alamat tujuan wajib diisi.';
    if (!recipient.trim()) errs.recipientName = 'Nama penerima wajib diisi.';
    if (!courier) errs.courier = 'Ekspedisi wajib dipilih.';
    if (courier === 'TIKI' && !courierService) errs.courierService = 'Layanan TIKI wajib dipilih.';
    if (courier === 'FADIL' && !fadilResi.trim()) errs.fadilResiNumber = 'No. Resi wajib diisi.';
    if (!itemType) errs.itemType = 'Jenis barang wajib dipilih.';
    if (itemType === 'LAINNYA' && !collapse(itemTypeOther)) errs.itemTypeOther = 'Jenis barang wajib diisi.';
    if (!items.some((it) => it.value.trim())) errs.items = 'Minimal satu barang sampel harus diisi.';
    setErrors(errs);
    if (Object.keys(errs).length) {
      toast.error('Data belum lengkap. Periksa kolom yang ditandai.');
      return false;
    }
    return true;
  }

  function openPreview() {
    if (!validate()) return;
    setShowPreview(true);
  }

  function resetForm() {
    setShipmentDate(todayYMD());
    setCustomer(null);
    setAddress('');
    setOriginalAddress(null);
    setAddressMode('transaction');
    setPhone('');
    setOriginalPhone(null);
    setPhoneMode('transaction');
    setCourier('');
    setCourierService('');
    setFadilResi('');
    setRecipient('');
    setItemType('');
    setItemTypeOther('');
    setItems([{ key: ++itemSeq, value: '' }]);
    setErrors({});
    setShowPreview(false);
  }

  async function handleSubmit() {
    setShowPreview(false);

    // Konfirmasi eksplisit sebelum memperbarui alamat master customer
    if (mode === 'create' && addressChanged && addressMode === 'master') {
      const ok = await confirm({
        title: 'Perbarui Alamat Master Customer',
        message: `Alamat master customer "${customer.label}" akan diubah menjadi:\n\n"${collapse(address)}"\n\nPerubahan berlaku untuk seluruh transaksi berikutnya. Lanjutkan?`,
        confirmText: 'Ya, Perbarui Master',
      });
      if (!ok) return; // alamat master tidak boleh berubah jika dibatalkan
    }

    // Konfirmasi eksplisit sebelum memperbarui nomor telepon master customer
    if (mode === 'create' && phoneChanged && phoneMode === 'master') {
      const ok = await confirm({
        title: 'Perbarui No. Telepon Master Customer',
        message: `No. telepon master customer "${customer.label}" akan diubah menjadi:\n\n"${collapse(phone)}"\n\nPerubahan berlaku untuk seluruh transaksi berikutnya. Lanjutkan?`,
        confirmText: 'Ya, Perbarui Master',
      });
      if (!ok) return; // telepon master tidak boleh berubah jika dibatalkan
    }

    const payload = {
      shipmentDate,
      customerId: customer.id,
      address: collapse(address),
      addressUpdateMode: addressMode,
      phoneNumber: collapse(phone),
      phoneUpdateMode: phoneMode,
      courier,
      courierService: courier === 'TIKI' ? courierService : null,
      fadilResiNumber: courier === 'FADIL' ? fadilResi : null,
      recipientName: recipient,
      itemType,
      itemTypeOther: itemType === 'LAINNYA' ? collapse(itemTypeOther) : null,
      items: items.map((it) => it.value),
    };
    if (isAdmin) payload.senderId = senderId;

    setSaving(true);
    try {
      if (mode === 'create') {
        const res = await api('/api/shipments', { method: 'POST', body: payload });
        toast.success(`Pengiriman ${res.shipment.transactionNumber} berhasil disimpan.`);
        resetForm();
        // Nomor transaksi baru akan dibuat otomatis pada input berikutnya
        api(`/api/shipments/next-number?date=${shipmentDate}`).then((r) => setNextNumber(r.number)).catch(() => {});
      } else {
        await api(`/api/shipments/${initial.id}`, { method: 'PUT', body: payload });
        toast.success(`Pengiriman ${initial.transactionNumber} berhasil diperbarui.`);
        router.push(`/shipments/${initial.id}`);
      }
    } catch (e) {
      if (e.data?.errors) setErrors(e.data.errors);
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  }

  const summaryRows = [
    ['Nomor Transaksi', mode === 'create' ? nextNumber : initial?.transactionNumber],
    ['Tanggal Pengiriman', shipmentDate.split('-').reverse().join('/')],
    ['Nama Pengirim', senders.find((s) => String(s.id) === senderId)?.fullName || user?.fullName],
    ['Customer', customer?.label || '-'],
    ['Alamat Tujuan', collapse(address) || '-'],
    ['No. Telepon Customer', collapse(phone) || '-'],
    ['Ekspedisi', courier === 'TIKI' ? `TIKI ${courierService}` : courier === 'FADIL' ? 'Artasindo' : '-'],
    courier === 'FADIL' ? ['No. Resi', fadilResi] : null,
    ['Nama Penerima', recipient || '-'],
    ['Jenis Barang', itemTypeLabel(itemType, itemTypeOther)],
    ['Barang Sampel', items.filter((i) => i.value.trim()).map((i) => i.value).join('; ')],
    ...(addressChanged ? [['Perubahan Alamat', addressMode === 'master' ? 'PERBARUI ALAMAT MASTER CUSTOMER' : 'Hanya untuk pengiriman ini']] : []),
    ...(phoneChanged ? [['Perubahan No. Telepon', phoneMode === 'master' ? 'PERBARUI NO. TELEPON MASTER CUSTOMER' : 'Hanya untuk pengiriman ini']] : []),
  ].filter(Boolean);

  return (
    <div>
      {/* Modal tambah customer baru */}
      <CustomerFormModal
        open={addModal}
        onClose={() => setAddModal(false)}
        mode="create"
        canEditName={false}
        onSaved={(c) => {
          handleSelectCustomer({ id: c.id, label: c.customerName, sub: c.address || '', phone: c.phoneNumber || '' });
          toast.success(`Customer "${c.customerName}" siap digunakan.`);
        }}
        prefillName={addPrefill}
      />
      {/* prefillName di-set saat membuka modal */}

      <Card className="p-5 lg:p-6">
        <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Field label="Nomor Transaksi" hint={mode === 'create' ? 'Dibuat otomatis oleh sistem, unik per transaksi.' : undefined}>
            <Input value={mode === 'create' ? nextNumber : initial?.transactionNumber} disabled className="bg-gray-50 font-mono text-xs font-semibold text-primary-700" />
          </Field>
          <Field label="Nama Pengirim Sampel" hint={isAdmin ? 'Admin dapat menginput atas nama User lain.' : 'Otomatis dari akun Anda, tidak dapat diubah.'}>
            {isAdmin ? (
              <Select value={senderId} onChange={(e) => setSenderId(e.target.value)} disabled={mode === 'edit' ? false : false}>
                {senders.map((s) => (
                  <option key={s.id} value={s.id}>{s.fullName}</option>
                ))}
              </Select>
            ) : (
              <Input value={user?.fullName || ''} disabled className="bg-gray-50" />
            )}
          </Field>
          <Field label="Tanggal Pengiriman" required error={errors.shipmentDate} hint={isAdmin ? 'Admin dapat mengubah tanggal.' : undefined}>
            <Input
              type="date"
              value={shipmentDate}
              onChange={(e) => setShipmentDate(e.target.value)}
              disabled={!isAdmin}
            />
          </Field>
        </div>

        <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Field label="Nama Customer" required error={errors.customerId} hint="Ketik untuk mencari dari ribuan customer.">
            <SearchableSelect
              value={customer}
              onSelect={handleSelectCustomer}
              fetcher={customerFetcher}
              allowCreate
              onCreate={(term) => {
                setAddPrefill(term || '');
                setAddModal(true);
              }}
              placeholder="Pilih / cari customer..."
            />
          </Field>
          <div />
        </div>

        <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Field label="Alamat Tujuan" required error={errors.address} hint={customer?.sub ? 'Alamat otomatis dari master customer. Dapat diubah langsung.' : 'Customer belum memiliki alamat. Silakan ketik alamat tujuan.'}>
              <Textarea
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Alamat tujuan pengiriman..."
                rows={3}
                maxLength={500}
              />
            </Field>
          </div>
          <Field label="No. Telepon Customer" error={errors.phoneNumber} hint={customer?.phone ? 'Nomor telepon otomatis dari master customer. Dapat diubah langsung.' : 'Customer belum memiliki nomor telepon. Isi bila diperlukan.'}>
            <Input
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setErrors((er) => ({ ...er, phoneNumber: undefined }));
              }}
              placeholder="Contoh: 0812-3456-7890"
              maxLength={100}
            />
          </Field>
        </div>

        {/* Pilihan mekanisme perubahan alamat & telepon */}
        {(addressChanged || phoneChanged) && (
          <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {addressChanged && (
            <div className="rounded-lg border border-orange-200 bg-orange-50 p-4">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-primary-700">
                <AlertTriangle size={15} /> Alamat berubah dari alamat master customer
              </p>
              <p className="mt-1 text-xs text-gray-500">Alamat master saat ini: {collapse(originalAddress) || '(kosong)'}</p>
              <div className="mt-3 space-y-2">
                <label className="flex cursor-pointer items-start gap-2 text-sm">
                  <input
                    type="radio"
                    name="addrMode"
                    className="mt-0.5 accent-primary-500"
                    checked={addressMode === 'transaction'}
                    onChange={() => setAddressMode('transaction')}
                  />
                  <span>
                    <span className="font-medium text-gray-700">Hanya untuk pengiriman ini</span>
                    <span className="block text-xs text-gray-400">Alamat master customer tetap tidak berubah.</span>
                  </span>
                </label>
                <label className="flex cursor-pointer items-start gap-2 text-sm">
                  <input
                    type="radio"
                    name="addrMode"
                    className="mt-0.5 accent-primary-500"
                    checked={addressMode === 'master'}
                    onChange={() => setAddressMode('master')}
                  />
                  <span>
                    <span className="font-medium text-gray-700">Perbarui alamat master customer</span>
                    <span className="block text-xs text-gray-400">
                      {mode === 'create'
                        ? 'Alamat baru dipakai untuk seluruh transaksi berikutnya (akan diminta konfirmasi).'
                        : 'Catatan: pada mode edit, alamat master tidak diubah otomatis. Ubah lewat menu Master Customer.'}
                    </span>
                  </span>
                </label>
              </div>
            </div>
            )}

            {phoneChanged && (
            <div className="rounded-lg border border-orange-200 bg-orange-50 p-4">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-primary-700">
                <AlertTriangle size={15} /> No. telepon berubah dari nomor telepon master customer
              </p>
              <p className="mt-1 text-xs text-gray-500">No. telepon master saat ini: {collapse(originalPhone) || '(kosong)'}</p>
              <div className="mt-3 space-y-2">
                <label className="flex cursor-pointer items-start gap-2 text-sm">
                  <input
                    type="radio"
                    name="phoneMode"
                    className="mt-0.5 accent-primary-500"
                    checked={phoneMode === 'transaction'}
                    onChange={() => setPhoneMode('transaction')}
                  />
                  <span>
                    <span className="font-medium text-gray-700">Hanya untuk pengiriman ini</span>
                    <span className="block text-xs text-gray-400">Nomor telepon master customer tetap tidak berubah.</span>
                  </span>
                </label>
                <label className="flex cursor-pointer items-start gap-2 text-sm">
                  <input
                    type="radio"
                    name="phoneMode"
                    className="mt-0.5 accent-primary-500"
                    checked={phoneMode === 'master'}
                    onChange={() => setPhoneMode('master')}
                  />
                  <span>
                    <span className="font-medium text-gray-700">Perbarui nomor telepon master customer</span>
                    <span className="block text-xs text-gray-400">
                      {mode === 'create'
                        ? 'Nomor baru dipakai untuk seluruh transaksi berikutnya (akan diminta konfirmasi).'
                        : 'Catatan: pada mode edit, nomor master tidak diubah otomatis. Ubah lewat menu Master Customer.'}
                    </span>
                  </span>
                </label>
              </div>
            </div>
            )}
          </div>
        )}

        <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Field label="Ekspedisi" required error={errors.courier}>
            <Select
              value={courier}
              onChange={(e) => {
                setCourier(e.target.value);
                setCourierService('');
                setFadilResi('');
                setErrors((er) => ({ ...er, courier: undefined, courierService: undefined, fadilResiNumber: undefined }));
              }}
            >
              <option value="">-- Pilih Ekspedisi --</option>
              <option value="TIKI">TIKI</option>
              <option value="FADIL">Artasindo</option>
            </Select>
          </Field>

          {courier === 'TIKI' && (
            <Field label="Layanan TIKI" required error={errors.courierService}>
              <Select value={courierService} onChange={(e) => setCourierService(e.target.value)}>
                <option value="">-- Pilih Layanan --</option>
                <option value="REGULER">TIKI REGULER</option>
                <option value="ONS">TIKI ONS</option>
              </Select>
            </Field>
          )}

          {courier === 'FADIL' && (
            <Field label="No. Resi" required error={errors.fadilResiNumber}>
              <Input
                value={fadilResi}
                onChange={(e) => setFadilResi(e.target.value)}
                placeholder="Contoh: FDL-2301"
                maxLength={100}
              />
            </Field>
          )}

          <Field label="Nama Penerima Sampel" required error={errors.recipientName}>
            <Input value={recipient} onChange={(e) => setRecipient(e.target.value)} placeholder="Nama penerima di lokasi tujuan" maxLength={200} />
          </Field>
        </div>

        {/* Jenis barang */}
        <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Field label="Jenis Barang" required error={errors.itemType} hint="Pilih jenis barang yang dikirim.">
            <Select
              value={itemType}
              onChange={(e) => {
                setItemType(e.target.value);
                if (e.target.value !== 'LAINNYA') setItemTypeOther('');
                setErrors((er) => ({ ...er, itemType: undefined, itemTypeOther: undefined }));
              }}
            >
              <option value="">-- Pilih Jenis Barang --</option>
              <option value="ZIPPER">Zipper</option>
              <option value="BENANG">Benang</option>
              <option value="LAINNYA">Lainnya</option>
            </Select>
          </Field>
          {itemType === 'LAINNYA' && (
            <Field label="Sebutkan Jenis Barang" required error={errors.itemTypeOther} hint="Tulis jenis barang secara manual.">
              <Input
                value={itemTypeOther}
                onChange={(e) => setItemTypeOther(e.target.value)}
                placeholder="Contoh: Dokumen, KMW, dll."
                maxLength={100}
              />
            </Field>
          )}
        </div>

        {/* Barang sampel multi-item */}
        <Field label="Barang Sampel yang Dikirim" required error={errors.items}>
          <div className="space-y-2">
            {items.map((it, idx) => (
              <div key={it.key} className="flex items-center gap-2">
                <span className="w-6 text-right text-xs text-gray-400">{idx + 1}.</span>
                <Input
                  value={it.value}
                  onChange={(e) =>
                    setItems((arr) => arr.map((x) => (x.key === it.key ? { ...x, value: e.target.value } : x)))
                  }
                  placeholder={`Contoh: Sample Product ${String.fromCharCode(65 + (idx % 26))}`}
                  maxLength={200}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  className="text-red-500 hover:bg-red-50"
                  disabled={items.length === 1}
                  onClick={() => handleRemoveItem(it.key)}
                  title="Hapus barang"
                >
                  <Trash2 size={15} />
                </Button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={handleAddItem}>
              <Plus size={14} /> Tambah Barang
            </Button>
          </div>
        </Field>

        <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-gray-100 pt-4">
          <Link href={mode === 'edit' ? `/shipments/${initial?.id}` : '/shipments'}>
            <Button type="button" variant="secondary">
              <ArrowLeft size={15} /> Kembali
            </Button>
          </Link>
          {mode === 'create' && (
            <Button type="button" variant="secondary" onClick={resetForm}>
              <RotateCcw size={15} /> Reset Form
            </Button>
          )}
          <Button type="button" onClick={openPreview} loading={saving}>
            <Save size={15} /> {mode === 'create' ? 'Simpan Pengiriman' : 'Simpan Perubahan'}
          </Button>
        </div>
      </Card>

      {/* Ringkasan sebelum simpan */}
      {showPreview && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-xl rounded-xl bg-white shadow-xl">
            <div className="border-b border-gray-100 px-5 py-4">
              <h3 className="font-semibold text-gray-800">Ringkasan Pengiriman</h3>
              <p className="text-xs text-gray-400">Periksa kembali data sebelum disimpan.</p>
            </div>
            <div className="max-h-[60vh] overflow-y-auto px-5 py-4">
              <table className="w-full text-sm">
                <tbody>
                  {summaryRows.map(([k, v], i) => (
                    <tr key={i} className="border-b border-gray-50">
                      <td className="w-44 py-2 align-top text-gray-500">{k}</td>
                      <td className="py-2 font-medium text-gray-800">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {addressChanged && (
                <div className={`mt-3 rounded-lg p-3 text-xs ${addressMode === 'master' ? 'bg-orange-50 text-primary-700' : 'bg-blue-50 text-blue-700'}`}>
                  {addressMode === 'master' ? (
                    <>
                      <b>Perhatian:</b> Alamat master customer akan diperbarui menjadi alamat di atas (akan diminta konfirmasi
                      sekali lagi setelah ini). Alamat master lama: {collapse(originalAddress) || '(kosong)'}
                    </>
                  ) : (
                    <>
                      <b>Info:</b> Alamat hanya berlaku untuk pengiriman ini. Alamat master customer tidak berubah.
                    </>
                  )}
                </div>
              )}
              {phoneChanged && (
                <div className={`mt-3 rounded-lg p-3 text-xs ${phoneMode === 'master' ? 'bg-orange-50 text-primary-700' : 'bg-blue-50 text-blue-700'}`}>
                  {phoneMode === 'master' ? (
                    <>
                      <b>Perhatian:</b> No. telepon master customer akan diperbarui menjadi nomor di atas (akan diminta konfirmasi
                      sekali lagi setelah ini). No. telepon master lama: {collapse(originalPhone) || '(kosong)'}
                    </>
                  ) : (
                    <>
                      <b>Info:</b> No. telepon hanya berlaku untuk pengiriman ini. Nomor telepon master customer tidak berubah.
                    </>
                  )}
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2 border-t border-gray-100 px-5 py-4">
              <Button variant="secondary" onClick={() => setShowPreview(false)} disabled={saving}>
                Periksa Ulang
              </Button>
              <Button onClick={handleSubmit} loading={saving}>
                <Save size={15} /> {addressChanged && addressMode === 'master' ? 'Konfirmasi & Simpan' : 'Konfirmasi & Simpan'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
