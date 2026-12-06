import { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  History,
  KeyRound,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
  UserX,
} from "lucide-react";
import { KECAMATAN_NGANJUK } from "../../shared/masterData";
import { apiFetch } from "../lib/api";
import { useToast } from "../context/ToastContext";
import type { AdminUserRow, AuditLogRow } from "../types";

export function AdminPanel() {
  const { showToast } = useToast();
  const [subTab, setSubTab] = useState<"users" | "audit">("users");

  // Users state
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [userTotal, setUserTotal] = useState(0);
  const [userPage, setUserPage] = useState(1);
  const [userTotalPages, setUserTotalPages] = useState(1);
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [kecFilter, setKecFilter] = useState("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Reset password modal
  const [resetTarget, setResetTarget] = useState<AdminUserRow | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [resetting, setResetting] = useState(false);

  // Audit logs state
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [logPage, setLogPage] = useState(1);
  const [logTotalPages, setLogTotalPages] = useState(1);
  const [loadingLogs, setLoadingLogs] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setUserPage(1);
      setDebouncedSearch(searchInput.trim());
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const fetchUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const params = new URLSearchParams({
        page: String(userPage),
        limit: "20",
        role: roleFilter,
        kecamatan: kecFilter,
        search: debouncedSearch,
      });
      const res = await apiFetch<{
        users: AdminUserRow[];
        total: number;
        totalPages: number;
      }>(`/api/admin/users?${params.toString()}`);

      setUsers(res.users);
      setUserTotal(res.total);
      setUserTotalPages(res.totalPages);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal memuat daftar akun.", "error");
    } finally {
      setLoadingUsers(false);
    }
  }, [userPage, roleFilter, kecFilter, debouncedSearch, showToast]);

  const fetchLogs = useCallback(async () => {
    setLoadingLogs(true);
    try {
      const res = await apiFetch<{
        logs: AuditLogRow[];
        totalPages: number;
      }>(`/api/admin/audit-logs?page=${logPage}&limit=25`);
      setLogs(res.logs);
      setLogTotalPages(res.totalPages);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal memuat log audit.", "error");
    } finally {
      setLoadingLogs(false);
    }
  }, [logPage, showToast]);

  useEffect(() => {
    if (subTab === "users") fetchUsers();
    else fetchLogs();
  }, [subTab, fetchUsers, fetchLogs]);

  const handleToggleStatus = async (u: AdminUserRow) => {
    try {
      const res = await apiFetch<{ message: string; isActive: boolean }>(
        `/api/admin/users/${u.id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ isActive: !u.isActive }),
        }
      );
      setUsers((prev) =>
        prev.map((row) => (row.id === u.id ? { ...row, isActive: res.isActive } : row))
      );
      showToast(res.message, "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal mengubah status akun.",
        "error"
      );
    }
  };

  const handleResetPassword = async () => {
    if (!resetTarget) return;
    if (newPassword.length < 6) {
      showToast("Kata sandi baru minimal 6 karakter.", "warning");
      return;
    }
    setResetting(true);
    try {
      const res = await apiFetch<{ message: string }>(
        `/api/admin/users/${resetTarget.id}/reset-password`,
        {
          method: "POST",
          body: JSON.stringify({ newPassword }),
        }
      );
      showToast(res.message, "success");
      setResetTarget(null);
      setNewPassword("");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal mereset password.", "error");
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-5 sm:p-8 shadow-sm border border-red-200 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-sdred-800 text-white flex items-center justify-center shrink-0 shadow-md">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-100 text-sdred-800 text-[10px] font-extrabold uppercase mb-1">
              Akses Eksklusif Administrator
            </span>
            <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 font-display">
              Manajemen Akun &amp; Audit Keamanan
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Kelola reset kata sandi Lembaga/Pengawas, aktivasi akun, serta pantau riwayat perubahan nilai &amp; KKTP.
            </p>
          </div>
        </div>

        <div className="flex bg-red-50 p-1 rounded-xl border border-red-100 self-start">
          <button
            type="button"
            onClick={() => setSubTab("users")}
            className={`px-3.5 py-2 rounded-lg text-xs font-extrabold transition cursor-pointer ${
              subTab === "users" ? "bg-sdred-700 text-white shadow-sm" : "text-sdred-900"
            }`}
          >
            Manajemen Akun ({userTotal})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("audit")}
            className={`px-3.5 py-2 rounded-lg text-xs font-extrabold transition flex items-center gap-1.5 cursor-pointer ${
              subTab === "audit" ? "bg-sdred-700 text-white shadow-sm" : "text-sdred-900"
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Audit Log</span>
          </button>
        </div>
      </div>

      {subTab === "users" ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari NPSN, NIP, atau Nama..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm outline-none focus:bg-white focus:ring-2 focus:ring-sdred-600"
              />
            </div>
            <div className="sm:col-span-3">
              <select
                value={roleFilter}
                onChange={(e) => {
                  setUserPage(1);
                  setRoleFilter(e.target.value);
                }}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-bold text-slate-700 outline-none"
              >
                <option value="ALL">Semua Peran</option>
                <option value="lembaga">Lembaga (SD)</option>
                <option value="pengawas">Pengawas SD</option>
                <option value="admin">Administrator</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <select
                value={kecFilter}
                onChange={(e) => {
                  setUserPage(1);
                  setKecFilter(e.target.value);
                }}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-bold text-slate-700 outline-none"
              >
                <option value="ALL">Semua Kecamatan</option>
                {KECAMATAN_NGANJUK.map((k) => (
                  <option key={k} value={k}>
                    Kec. {k}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-1 flex justify-end">
              <button
                type="button"
                onClick={fetchUsers}
                className="w-full px-3 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-sdred-800 border border-red-200 flex items-center justify-center cursor-pointer"
                title="Refresh Daftar Akun"
              >
                <RefreshCw className={`w-4 h-4 ${loadingUsers ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-red-50 border-b border-red-100 text-[10px] sm:text-[11px] font-extrabold uppercase text-sdred-950">
                  <th className="py-3 px-3">Username (NPSN/NIP)</th>
                  <th className="py-3 px-3">Nama Lengkap / Satuan</th>
                  <th className="py-3 px-3">Peran</th>
                  <th className="py-3 px-3">Kecamatan</th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-3 text-center">Aksi Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {loadingUsers ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      Memuat daftar akun...
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      Tidak ada akun yang sesuai filter.
                    </td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr key={u.id} className="hover:bg-red-50/30">
                      <td className="py-3 px-3 font-mono text-xs font-bold text-slate-800">
                        {u.username}
                      </td>
                      <td className="py-3 px-3 font-bold text-slate-900">{u.fullName}</td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-slate-100 text-slate-700">
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600">{u.kecamatan}</td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                            u.isActive
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {u.isActive ? "Aktif" : "Nonaktif"}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setResetTarget(u);
                              setNewPassword("");
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 text-[11px] font-extrabold flex items-center gap-1 cursor-pointer"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                            <span>Reset Sandi</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(u)}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold flex items-center gap-1 cursor-pointer ${
                              u.isActive
                                ? "bg-red-100 hover:bg-red-200 text-red-800"
                                : "bg-emerald-100 hover:bg-emerald-200 text-emerald-800"
                            }`}
                          >
                            {u.isActive ? (
                              <>
                                <UserX className="w-3.5 h-3.5" />
                                <span>Nonaktifkan</span>
                              </>
                            ) : (
                              <>
                                <UserCheck className="w-3.5 h-3.5" />
                                <span>Aktifkan</span>
                              </>
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {userTotalPages > 1 && (
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
              <span>
                Halaman {userPage} / {userTotalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={userPage <= 1}
                  onClick={() => setUserPage((p) => p - 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 disabled:opacity-40 flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Prev
                </button>
                <button
                  type="button"
                  disabled={userPage >= userTotalPages}
                  onClick={() => setUserPage((p) => p + 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 disabled:opacity-40 flex items-center gap-1"
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={fetchLogs}
              className="px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-sdred-800 border border-red-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingLogs ? "animate-spin" : ""}`} />
              <span>Muat Ulang Log</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-red-50 border-b border-red-100 text-[10px] sm:text-[11px] font-extrabold uppercase text-sdred-950">
                  <th className="py-2.5 px-3">Waktu</th>
                  <th className="py-2.5 px-3">Pelaku</th>
                  <th className="py-2.5 px-3">Aksi</th>
                  <th className="py-2.5 px-3">NPSN Target</th>
                  <th className="py-2.5 px-3">IP Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {loadingLogs ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      Memuat log audit...
                    </td>
                  </tr>
                ) : logs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      Belum ada catatan audit.
                    </td>
                  </tr>
                ) : (
                  logs.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 whitespace-nowrap text-slate-600">
                        {new Date(l.createdAt).toLocaleString("id-ID")}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="font-bold text-slate-800">{l.actorName}</span>{" "}
                        <span className="text-slate-500">({l.actorUsername})</span>
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-sdred-800">
                        {l.action}
                      </td>
                      <td className="py-2.5 px-3 font-mono">{l.targetNpsn}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-500">{l.ipAddress}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {logTotalPages > 1 && (
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
              <span>
                Halaman {logPage} / {logTotalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={logPage <= 1}
                  onClick={() => setLogPage((p) => p - 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 disabled:opacity-40"
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={logPage >= logTotalPages}
                  onClick={() => setLogPage((p) => p + 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal Reset Password */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h4 className="text-base font-extrabold text-slate-900">
              Reset Kata Sandi Pengguna
            </h4>
            <p className="text-xs text-slate-600">
              Akun: <strong>{resetTarget.fullName}</strong> ({resetTarget.username})
            </p>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Kata Sandi Baru (Minimal 6 karakter)
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Masukkan password baru"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-sdred-600"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={resetting}
                onClick={handleResetPassword}
                className="px-4 py-2 rounded-xl bg-sdred-700 hover:bg-sdred-800 text-white text-xs font-extrabold cursor-pointer"
              >
                {resetting ? "Memproses..." : "Simpan Password Baru"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
