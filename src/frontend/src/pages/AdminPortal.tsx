import {
  type Appointment,
  AppointmentStatus,
  type DoctorProfile,
  type FinancialSummary,
  type InventoryItem,
  type PatientProfile,
  SubscriptionTier,
} from "@/backend";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useActor } from "@/hooks/useActor";
import { useInternetIdentity } from "@/hooks/useInternetIdentity";
import { useNavigate } from "@tanstack/react-router";
import {
  Activity,
  Calendar,
  CheckCircle,
  Clock,
  DollarSign,
  Loader2,
  LogOut,
  Package,
  Pencil,
  Plus,
  Stethoscope,
  Trash2,
  TrendingUp,
  Users,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

type Tab =
  | "dashboard"
  | "appointments"
  | "doctors"
  | "patients"
  | "inventory"
  | "finance";

function statusBadge(status: AppointmentStatus) {
  switch (status) {
    case AppointmentStatus.pending:
      return (
        <Badge className="bg-amber-100 text-amber-700 border-amber-200">
          Pending
        </Badge>
      );
    case AppointmentStatus.confirmed:
      return (
        <Badge className="bg-blue-100 text-blue-700 border-blue-200">
          Confirmed
        </Badge>
      );
    case AppointmentStatus.completed:
      return (
        <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200">
          Completed
        </Badge>
      );
    case AppointmentStatus.cancelled:
      return (
        <Badge className="bg-red-100 text-red-700 border-red-200">
          Cancelled
        </Badge>
      );
    default:
      return <Badge variant="outline">{String(status)}</Badge>;
  }
}

export default function AdminPortal() {
  const navigate = useNavigate();
  const { identity, clear } = useInternetIdentity();
  const { actor, isFetching } = useActor();

  const [tab, setTab] = useState<Tab>("dashboard");
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);
  const [patients, setPatients] = useState<PatientProfile[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [finance, setFinance] = useState<FinancialSummary | null>(null);
  const [loading, setLoading] = useState(true);

  // Inventory modal
  const [invOpen, setInvOpen] = useState(false);
  const [invEdit, setInvEdit] = useState<InventoryItem | null>(null);
  const [invName, setInvName] = useState("");
  const [invCategory, setInvCategory] = useState("");
  const [invQuantity, setInvQuantity] = useState("");
  const [invUnit, setInvUnit] = useState("");
  const [invReorder, setInvReorder] = useState("");
  const [invSaving, setInvSaving] = useState(false);

  useEffect(() => {
    if (!identity) {
      navigate({ to: "/auth" });
      return;
    }
    if (isFetching || !actor) return;
    void loadData();
  }, [identity, actor, isFetching, navigate]);

  async function loadData() {
    if (!actor) return;
    setLoading(true);
    try {
      const [appts, docs, pats, inv, fin] = await Promise.all([
        actor.getAllAppointments(),
        actor.getAllDoctors(),
        actor.getAllPatients(),
        actor.getAllInventory(),
        actor.getFinancialSummary(),
      ]);
      setAppointments(appts);
      setDoctors(docs);
      setPatients(pats);
      setInventory(inv);
      setFinance(fin);
    } catch (e) {
      toast.error(`Failed to load: ${String(e)}`);
    } finally {
      setLoading(false);
    }
  }

  function openNewInventory() {
    setInvEdit(null);
    setInvName("");
    setInvCategory("");
    setInvQuantity("");
    setInvUnit("");
    setInvReorder("");
    setInvOpen(true);
  }

  function openEditInventory(item: InventoryItem) {
    setInvEdit(item);
    setInvName(item.name);
    setInvCategory(item.category);
    setInvQuantity(String(item.quantity));
    setInvUnit(item.unit);
    setInvReorder(String(item.reorderLevel));
    setInvOpen(true);
  }

  async function handleInvSave() {
    if (!actor) return;
    setInvSaving(true);
    const now = BigInt(Date.now()) * 1_000_000n;
    try {
      if (invEdit) {
        await actor.updateInventoryItem({
          ...invEdit,
          name: invName,
          category: invCategory,
          quantity: BigInt(invQuantity),
          unit: invUnit,
          reorderLevel: BigInt(invReorder),
          updatedAt: now,
        });
        toast.success("Item updated.");
      } else {
        const newItem: InventoryItem = {
          id: crypto.randomUUID(),
          name: invName,
          category: invCategory,
          quantity: BigInt(invQuantity),
          unit: invUnit,
          reorderLevel: BigInt(invReorder),
          createdAt: now,
          updatedAt: now,
        };
        await actor.createInventoryItem(newItem);
        toast.success("Item created.");
      }
      setInvOpen(false);
      void loadData();
    } catch (e) {
      toast.error(`Failed: ${String(e)}`);
    } finally {
      setInvSaving(false);
    }
  }

  async function handleDeleteInventory(id: string) {
    if (!actor) return;
    try {
      await actor.deleteInventoryItem(id);
      toast.success("Item deleted.");
      void loadData();
    } catch (e) {
      toast.error(String(e));
    }
  }

  const navItems: { id: Tab; label: string; icon: React.ReactNode }[] = [
    {
      id: "dashboard",
      label: "Dashboard",
      icon: <Activity className="w-5 h-5" />,
    },
    {
      id: "appointments",
      label: "Appointments",
      icon: <Calendar className="w-5 h-5" />,
    },
    {
      id: "doctors",
      label: "Doctors",
      icon: <Stethoscope className="w-5 h-5" />,
    },
    { id: "patients", label: "Patients", icon: <Users className="w-5 h-5" /> },
    {
      id: "inventory",
      label: "Inventory",
      icon: <Package className="w-5 h-5" />,
    },
    {
      id: "finance",
      label: "Finance",
      icon: <DollarSign className="w-5 h-5" />,
    },
  ];

  if (loading || isFetching) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2
          className="w-8 h-8 animate-spin text-primary"
          data-ocid="admin.loading_state"
        />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <aside
        className="w-64 bg-primary text-white flex flex-col shrink-0"
        data-ocid="admin.panel"
      >
        <div className="p-6 border-b border-white/20">
          <div className="flex items-center gap-2 mb-1">
            <Activity className="w-5 h-5" />
            <span className="font-bold">Aura Standard</span>
          </div>
          <p className="text-white/60 text-xs">Admin Portal</p>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => (
            <button
              type="button"
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                tab === item.id
                  ? "bg-white/20 text-white"
                  : "text-white/70 hover:bg-white/10 hover:text-white"
              }`}
              data-ocid={`admin.${item.id}.tab`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-white/20">
          <button
            type="button"
            onClick={() => {
              clear();
              navigate({ to: "/" });
            }}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-white/70 hover:bg-white/10 hover:text-white text-sm transition-colors"
            data-ocid="admin.logout.button"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto">
        {/* Dashboard */}
        {tab === "dashboard" && (
          <div className="p-8" data-ocid="admin.dashboard.section">
            <h1 className="text-2xl font-bold mb-1">Admin Dashboard</h1>
            <p className="text-muted-foreground mb-8">
              Platform overview and key metrics.
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              {[
                {
                  label: "Total Appointments",
                  value: finance
                    ? Number(finance.totalAppointments).toLocaleString()
                    : appointments.length,
                  icon: <Calendar className="w-5 h-5" />,
                  color: "text-blue-600 bg-blue-50",
                },
                {
                  label: "Doctors",
                  value: doctors.length,
                  icon: <Stethoscope className="w-5 h-5" />,
                  color: "text-teal-600 bg-teal-50",
                },
                {
                  label: "Patients",
                  value: patients.length,
                  icon: <Users className="w-5 h-5" />,
                  color: "text-violet-600 bg-violet-50",
                },
                {
                  label: "Premium Subscribers",
                  value: finance
                    ? Number(finance.totalPremiumSubscribers).toLocaleString()
                    : "–",
                  icon: <TrendingUp className="w-5 h-5" />,
                  color: "text-amber-600 bg-amber-50",
                },
              ].map((s) => (
                <Card key={s.label} className="shadow-sm">
                  <CardContent className="pt-5">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${s.color}`}
                    >
                      {s.icon}
                    </div>
                    <div className="text-2xl font-bold">{s.value}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {s.label}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            {finance && (
              <div className="grid md:grid-cols-2 gap-4">
                <Card className="shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-base">
                      Appointment Breakdown
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {[
                      {
                        label: "Pending",
                        value: Number(finance.pendingAppointments),
                        icon: <Clock className="w-4 h-4 text-amber-500" />,
                      },
                      {
                        label: "Confirmed",
                        value: Number(finance.confirmedAppointments),
                        icon: <CheckCircle className="w-4 h-4 text-blue-500" />,
                      },
                      {
                        label: "Completed",
                        value: Number(finance.completedAppointments),
                        icon: (
                          <CheckCircle className="w-4 h-4 text-emerald-500" />
                        ),
                      },
                      {
                        label: "Cancelled",
                        value: Number(finance.cancelledAppointments),
                        icon: <XCircle className="w-4 h-4 text-red-500" />,
                      },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2 text-sm">
                          {row.icon}
                          {row.label}
                        </div>
                        <span className="font-semibold">
                          {row.value.toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
                <Card className="shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-base">
                      Revenue Estimate
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-primary">
                      $
                      {(
                        Number(finance.monthlyRevenueEstimate) / 100
                      ).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Monthly estimate (from premium subs)
                    </p>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        )}

        {/* Appointments */}
        {tab === "appointments" && (
          <div className="p-8" data-ocid="admin.appointments.section">
            <h1 className="text-2xl font-bold mb-6">All Appointments</h1>
            <Card className="shadow-sm">
              <Table data-ocid="admin.appointments.table">
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Date & Time</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {appointments.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={4}
                        className="text-center text-muted-foreground py-10"
                        data-ocid="admin.appointments.empty_state"
                      >
                        No appointments found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    appointments.map((a, i) => (
                      <TableRow
                        key={a.id}
                        data-ocid={`admin.appointments.row.${i + 1}`}
                      >
                        <TableCell className="font-mono text-xs">
                          {a.id.slice(0, 12)}…
                        </TableCell>
                        <TableCell>{a.dateTime}</TableCell>
                        <TableCell>{a.reason}</TableCell>
                        <TableCell>{statusBadge(a.status)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </Card>
          </div>
        )}

        {/* Doctors */}
        {tab === "doctors" && (
          <div className="p-8" data-ocid="admin.doctors.section">
            <h1 className="text-2xl font-bold mb-6">All Doctors</h1>
            <Card className="shadow-sm">
              <Table data-ocid="admin.doctors.table">
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Specialty</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Availability</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {doctors.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={4}
                        className="text-center text-muted-foreground py-10"
                        data-ocid="admin.doctors.empty_state"
                      >
                        No doctors registered.
                      </TableCell>
                    </TableRow>
                  ) : (
                    doctors.map((d, i) => (
                      <TableRow
                        key={d.licenseNumber}
                        data-ocid={`admin.doctors.row.${i + 1}`}
                      >
                        <TableCell className="font-medium">{d.name}</TableCell>
                        <TableCell className="capitalize">
                          {d.specialty}
                        </TableCell>
                        <TableCell>{d.email}</TableCell>
                        <TableCell>
                          <Badge
                            className={
                              d.availability === "available"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-gray-100 text-gray-600"
                            }
                          >
                            {d.availability}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </Card>
          </div>
        )}

        {/* Patients */}
        {tab === "patients" && (
          <div className="p-8" data-ocid="admin.patients.section">
            <h1 className="text-2xl font-bold mb-6">All Patients</h1>
            <Card className="shadow-sm">
              <Table data-ocid="admin.patients.table">
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Subscription</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {patients.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={4}
                        className="text-center text-muted-foreground py-10"
                        data-ocid="admin.patients.empty_state"
                      >
                        No patients registered.
                      </TableCell>
                    </TableRow>
                  ) : (
                    patients.map((p, i) => (
                      <TableRow
                        key={p.email}
                        data-ocid={`admin.patients.row.${i + 1}`}
                      >
                        <TableCell className="font-medium">{p.name}</TableCell>
                        <TableCell>{p.email}</TableCell>
                        <TableCell>{p.phoneNumber}</TableCell>
                        <TableCell>
                          {p.subscriptionTier === SubscriptionTier.premium ? (
                            <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200">
                              Premium
                            </Badge>
                          ) : (
                            <Badge variant="outline">Free</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </Card>
          </div>
        )}

        {/* Inventory */}
        {tab === "inventory" && (
          <div className="p-8" data-ocid="admin.inventory.section">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-2xl font-bold">Inventory</h1>
                <p className="text-muted-foreground">
                  Manage medical supplies and equipment.
                </p>
              </div>
              <Button
                className="bg-primary text-primary-foreground hover:bg-primary/90"
                onClick={openNewInventory}
                data-ocid="admin.inventory.primary_button"
              >
                <Plus className="w-4 h-4 mr-1" />
                Add Item
              </Button>
            </div>
            <Card className="shadow-sm">
              <Table data-ocid="admin.inventory.table">
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead>Unit</TableHead>
                    <TableHead>Reorder At</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {inventory.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="text-center text-muted-foreground py-10"
                        data-ocid="admin.inventory.empty_state"
                      >
                        No inventory items.
                      </TableCell>
                    </TableRow>
                  ) : (
                    inventory.map((item, i) => (
                      <TableRow
                        key={item.id}
                        data-ocid={`admin.inventory.row.${i + 1}`}
                      >
                        <TableCell className="font-medium">
                          {item.name}
                        </TableCell>
                        <TableCell>{item.category}</TableCell>
                        <TableCell>
                          <span
                            className={
                              Number(item.quantity) <= Number(item.reorderLevel)
                                ? "text-red-600 font-semibold"
                                : ""
                            }
                          >
                            {Number(item.quantity).toLocaleString()}
                          </span>
                        </TableCell>
                        <TableCell>{item.unit}</TableCell>
                        <TableCell>
                          {Number(item.reorderLevel).toLocaleString()}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openEditInventory(item)}
                              data-ocid={`admin.inventory.edit_button.${i + 1}`}
                            >
                              <Pencil className="w-3 h-3" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-red-600 border-red-200 hover:bg-red-50"
                              onClick={() => handleDeleteInventory(item.id)}
                              data-ocid={`admin.inventory.delete_button.${i + 1}`}
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </Card>
          </div>
        )}

        {/* Finance */}
        {tab === "finance" && (
          <div className="p-8" data-ocid="admin.finance.section">
            <h1 className="text-2xl font-bold mb-1">Financial Dashboard</h1>
            <p className="text-muted-foreground mb-8">
              Revenue overview, appointment breakdown, and financial health
              metrics.
            </p>
            {finance ? (
              <div className="space-y-8">
                {/* Revenue Overview */}
                <div>
                  <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <DollarSign className="w-5 h-5 text-emerald-600" />
                    Revenue Overview
                  </h2>
                  <div className="grid md:grid-cols-3 gap-4">
                    {(() => {
                      const subRevenue =
                        Number(finance.totalPremiumSubscribers) * 29;
                      const apptRevenue =
                        Number(finance.completedAppointments) * 50;
                      const totalRevenue = subRevenue + apptRevenue;
                      return [
                        {
                          label: "Total Monthly Revenue",
                          value: `$${totalRevenue.toLocaleString("en-US", { minimumFractionDigits: 2 })}`,
                          sub: "Subscriptions + appointments",
                          icon: <DollarSign className="w-6 h-6" />,
                          gradient: "from-emerald-500 to-teal-600",
                        },
                        {
                          label: "Subscription Revenue",
                          value: `$${subRevenue.toLocaleString("en-US", { minimumFractionDigits: 2 })}`,
                          sub: `${Number(finance.totalPremiumSubscribers)} subscribers × $29/mo`,
                          icon: <TrendingUp className="w-6 h-6" />,
                          gradient: "from-primary to-primary/70",
                        },
                        {
                          label: "Appointment Revenue",
                          value: `$${apptRevenue.toLocaleString("en-US", { minimumFractionDigits: 2 })}`,
                          sub: `${Number(finance.completedAppointments)} completed × $50`,
                          icon: <Calendar className="w-6 h-6" />,
                          gradient: "from-blue-500 to-blue-700",
                        },
                      ].map((card) => (
                        <Card
                          key={card.label}
                          className="shadow-sm overflow-hidden"
                        >
                          <div
                            className={`bg-gradient-to-br ${card.gradient} p-4 text-white`}
                          >
                            <div className="flex items-center justify-between mb-3">
                              <div className="opacity-80">{card.icon}</div>
                            </div>
                            <div className="text-3xl font-bold">
                              {card.value}
                            </div>
                            <div className="text-sm opacity-80 mt-1">
                              {card.label}
                            </div>
                          </div>
                          <CardContent className="py-3 px-4">
                            <p className="text-xs text-muted-foreground">
                              {card.sub}
                            </p>
                          </CardContent>
                        </Card>
                      ));
                    })()}
                  </div>
                </div>

                {/* Appointment Breakdown */}
                <div>
                  <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <Activity className="w-5 h-5 text-blue-600" />
                    Appointment Breakdown
                  </h2>
                  <div className="grid md:grid-cols-4 gap-4 mb-6">
                    {[
                      {
                        label: "Pending",
                        value: Number(finance.pendingAppointments),
                        icon: <Clock className="w-5 h-5" />,
                        color: "text-amber-600 bg-amber-50",
                      },
                      {
                        label: "Confirmed",
                        value: Number(finance.confirmedAppointments),
                        icon: <CheckCircle className="w-5 h-5" />,
                        color: "text-blue-600 bg-blue-50",
                      },
                      {
                        label: "Completed",
                        value: Number(finance.completedAppointments),
                        icon: <CheckCircle className="w-5 h-5" />,
                        color: "text-emerald-600 bg-emerald-50",
                      },
                      {
                        label: "Cancelled",
                        value: Number(finance.cancelledAppointments),
                        icon: <XCircle className="w-5 h-5" />,
                        color: "text-red-600 bg-red-50",
                      },
                    ].map((s) => (
                      <Card key={s.label} className="shadow-sm">
                        <CardContent className="pt-5">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${s.color}`}
                          >
                            {s.icon}
                          </div>
                          <div className="text-2xl font-bold">
                            {s.value.toLocaleString()}
                          </div>
                          <div className="text-xs text-muted-foreground mt-0.5">
                            {s.label}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  {/* Horizontal bar chart */}
                  {Number(finance.totalAppointments) > 0 && (
                    <Card className="shadow-sm">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">
                          Appointment Status Distribution
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {[
                          {
                            label: "Completed",
                            value: Number(finance.completedAppointments),
                            color: "bg-emerald-500",
                          },
                          {
                            label: "Confirmed",
                            value: Number(finance.confirmedAppointments),
                            color: "bg-blue-500",
                          },
                          {
                            label: "Pending",
                            value: Number(finance.pendingAppointments),
                            color: "bg-amber-500",
                          },
                          {
                            label: "Cancelled",
                            value: Number(finance.cancelledAppointments),
                            color: "bg-red-400",
                          },
                        ].map((bar) => {
                          const total = Number(finance.totalAppointments);
                          const pct =
                            total > 0
                              ? Math.round((bar.value / total) * 100)
                              : 0;
                          return (
                            <div
                              key={bar.label}
                              className="flex items-center gap-3"
                            >
                              <span className="text-xs text-muted-foreground w-20 shrink-0">
                                {bar.label}
                              </span>
                              <div className="flex-1 h-6 bg-muted/30 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${bar.color} transition-all duration-500`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <span className="text-xs font-semibold w-12 text-right">
                                {pct}%
                              </span>
                            </div>
                          );
                        })}
                      </CardContent>
                    </Card>
                  )}
                </div>

                {/* Financial Health */}
                <div>
                  <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-primary" />
                    Financial Health
                  </h2>
                  <div className="grid md:grid-cols-3 gap-4">
                    {(() => {
                      const totalPatients = patients.length;
                      const premiumSubs = Number(
                        finance.totalPremiumSubscribers,
                      );
                      const completedAppts = Number(
                        finance.completedAppointments,
                      );
                      const subRevenue = premiumSubs * 29;
                      const apptRevenue = completedAppts * 50;
                      const totalRevenue = subRevenue + apptRevenue;
                      const conversionRate =
                        totalPatients > 0
                          ? ((premiumSubs / totalPatients) * 100).toFixed(1)
                          : "0.0";
                      const avgRevenuePerPatient =
                        totalPatients > 0
                          ? (totalRevenue / totalPatients).toFixed(2)
                          : "0.00";
                      return [
                        {
                          label: "Revenue per Completed Appt.",
                          value: "$50.00",
                          sub: "Fixed flat fee",
                          icon: <DollarSign className="w-5 h-5" />,
                          color: "text-emerald-600 bg-emerald-50",
                        },
                        {
                          label: "Premium Conversion Rate",
                          value: `${conversionRate}%`,
                          sub: `${premiumSubs} of ${totalPatients} patients`,
                          icon: <TrendingUp className="w-5 h-5" />,
                          color: "text-primary bg-primary/10",
                        },
                        {
                          label: "Avg. Revenue per Patient",
                          value: `$${avgRevenuePerPatient}`,
                          sub: "Total revenue / total patients",
                          icon: <Activity className="w-5 h-5" />,
                          color: "text-blue-600 bg-blue-50",
                        },
                      ].map((m) => (
                        <Card key={m.label} className="shadow-sm">
                          <CardContent className="pt-5">
                            <div
                              className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${m.color}`}
                            >
                              {m.icon}
                            </div>
                            <div className="text-2xl font-bold">{m.value}</div>
                            <div className="text-sm font-medium mt-0.5">
                              {m.label}
                            </div>
                            <div className="text-xs text-muted-foreground mt-1">
                              {m.sub}
                            </div>
                          </CardContent>
                        </Card>
                      ));
                    })()}
                  </div>
                </div>
              </div>
            ) : (
              <p
                className="text-muted-foreground"
                data-ocid="admin.finance.empty_state"
              >
                Financial data unavailable.
              </p>
            )}
          </div>
        )}
      </main>

      {/* Inventory Dialog */}
      <Dialog open={invOpen} onOpenChange={setInvOpen}>
        <DialogContent data-ocid="admin.inventory.dialog">
          <DialogHeader>
            <DialogTitle>
              {invEdit ? "Edit Inventory Item" : "Add Inventory Item"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Name</Label>
                <Input
                  value={invName}
                  onChange={(e) => setInvName(e.target.value)}
                  placeholder="Item name"
                  data-ocid="admin.inventory.input"
                />
              </div>
              <div className="space-y-1">
                <Label>Category</Label>
                <Input
                  value={invCategory}
                  onChange={(e) => setInvCategory(e.target.value)}
                  placeholder="e.g. Medication"
                  data-ocid="admin.inventory.input"
                />
              </div>
              <div className="space-y-1">
                <Label>Quantity</Label>
                <Input
                  type="number"
                  value={invQuantity}
                  onChange={(e) => setInvQuantity(e.target.value)}
                  placeholder="100"
                  data-ocid="admin.inventory.input"
                />
              </div>
              <div className="space-y-1">
                <Label>Unit</Label>
                <Input
                  value={invUnit}
                  onChange={(e) => setInvUnit(e.target.value)}
                  placeholder="boxes, vials…"
                  data-ocid="admin.inventory.input"
                />
              </div>
              <div className="col-span-2 space-y-1">
                <Label>Reorder Level</Label>
                <Input
                  type="number"
                  value={invReorder}
                  onChange={(e) => setInvReorder(e.target.value)}
                  placeholder="20"
                  data-ocid="admin.inventory.input"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setInvOpen(false)}
              data-ocid="admin.inventory.cancel_button"
            >
              Cancel
            </Button>
            <Button
              className="bg-primary text-primary-foreground hover:bg-primary/90"
              onClick={handleInvSave}
              disabled={
                invSaving ||
                !invName ||
                !invCategory ||
                !invQuantity ||
                !invUnit
              }
              data-ocid="admin.inventory.confirm_button"
            >
              {invSaving ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : null}
              {invEdit ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
