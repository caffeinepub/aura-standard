import {
  type Appointment,
  AppointmentStatus,
  type DoctorProfile,
  type MedicalReport,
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
import { Textarea } from "@/components/ui/textarea";
import { useActor } from "@/hooks/useActor";
import { useInternetIdentity } from "@/hooks/useInternetIdentity";
import type { Principal } from "@icp-sdk/core/principal";
import { useNavigate } from "@tanstack/react-router";
import {
  Activity,
  Calendar,
  CheckCircle,
  Clock,
  CreditCard,
  FileText,
  Loader2,
  Lock,
  LogOut,
  Star,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

type Tab = "dashboard" | "appointments" | "reports" | "subscription";

interface DoctorEntry {
  id: Principal;
  profile: DoctorProfile;
}

function specialtyLabel(d: DoctorEntry): string {
  const s = d.profile.specialty;
  if (typeof s === "string") return s;
  const obj = s as unknown as Record<string, null>;
  if ("cardiology" in obj) return "cardiology";
  if ("general" in obj) return "general";
  if ("dermatology" in obj) return "dermatology";
  if ("neurology" in obj) return "neurology";
  return String(s);
}

function specialtyDisplay(d: DoctorEntry): string {
  const label = specialtyLabel(d);
  if (label === "general") return "General Practice";
  return label.charAt(0).toUpperCase() + label.slice(1);
}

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

export default function PatientPortal() {
  const navigate = useNavigate();
  const { identity, clear } = useInternetIdentity();
  const { actor, isFetching } = useActor();

  const [tab, setTab] = useState<Tab>("dashboard");
  const [profile, setProfile] = useState<PatientProfile | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [reports, setReports] = useState<MedicalReport[]>([]);
  const [doctors, setDoctors] = useState<DoctorEntry[]>([]);
  const [loading, setLoading] = useState(true);

  // Book appointment modal
  const [bookOpen, setBookOpen] = useState(false);
  const [bookDoctorId, setBookDoctorId] = useState<Principal | null>(null);
  const [bookDateTime, setBookDateTime] = useState("");
  const [bookReason, setBookReason] = useState("");
  const [booking, setBooking] = useState(false);
  const [bookDeptFilter, setBookDeptFilter] = useState("");

  // Stripe session handling
  const [stripeProcessing, setStripeProcessing] = useState(false);

  useEffect(() => {
    if (!identity) {
      navigate({ to: "/auth" });
      return;
    }
    if (isFetching || !actor) return;
    void loadData();
  }, [identity, actor, isFetching, navigate]);

  // Handle Stripe redirect with session_id
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get("session_id");
    if (sessionId && actor) {
      void handleStripeReturn(sessionId);
    }
  }, [actor]);

  async function loadData() {
    if (!actor) return;
    setLoading(true);
    try {
      // Seed sample doctors, then fetch directory via raw actor
      const rawActor = actor as any;
      try {
        if (typeof rawActor.seedSampleDoctors === "function") {
          await rawActor.seedSampleDoctors();
        }
      } catch {
        // ignore if already seeded or unsupported
      }

      let doctorEntries: DoctorEntry[] = [];
      try {
        if (typeof rawActor.getDoctorDirectory === "function") {
          doctorEntries = await rawActor.getDoctorDirectory();
        }
      } catch {
        // fallback: no doctors
      }

      const [appts, reps, prof] = await Promise.all([
        actor.getMyAppointments(),
        actor.getMyMedicalReports(),
        actor.getCallerUserProfile(),
      ]);
      setAppointments(appts);
      setReports(reps);
      setDoctors(doctorEntries);
      let patProfile: PatientProfile | null = null;
      if (prof?.userType) {
        try {
          if (identity) {
            patProfile = await actor.getPatientProfile(identity.getPrincipal());
            setProfile(patProfile);
          }
        } catch {
          // not a patient
        }
      }
      if (!patProfile) {
        toast.error("Please register as a patient first.");
        navigate({ to: "/auth" });
        return;
      }
    } catch (e) {
      toast.error(`Failed to load data: ${String(e)}`);
    } finally {
      setLoading(false);
    }
  }

  async function handleStripeReturn(sessionId: string) {
    if (!actor) return;
    setStripeProcessing(true);
    try {
      const status = await actor.getStripeSessionStatus(sessionId);
      if (status.__kind__ === "completed") {
        await actor.upgradeToPremiumSession(sessionId);
        toast.success("Welcome to Premium! Your subscription is now active.");
        void loadData();
        navigate({ to: "/patient", replace: true });
      } else if (status.__kind__ === "failed") {
        toast.error(`Payment failed: ${status.failed.error}`);
        navigate({ to: "/patient", replace: true });
      }
    } catch (e) {
      toast.error(`Could not verify payment: ${String(e)}`);
    } finally {
      setStripeProcessing(false);
    }
  }

  async function handleBookAppointment() {
    if (!actor || !bookDoctorId) return;
    setBooking(true);
    try {
      await actor.bookAppointment(bookDoctorId, bookDateTime, bookReason);
      toast.success("Appointment booked!");
      setBookOpen(false);
      setBookDoctorId(null);
      setBookDateTime("");
      setBookReason("");
      setBookDeptFilter("");
      void loadData();
    } catch (e) {
      toast.error(`Booking failed: ${String(e)}`);
    } finally {
      setBooking(false);
    }
  }

  async function handleCancelAppointment(id: string) {
    if (!actor) return;
    try {
      await actor.cancelAppointment(id);
      toast.success("Appointment cancelled.");
      void loadData();
    } catch (e) {
      toast.error(`Failed: ${String(e)}`);
    }
  }

  async function handleUpgrade() {
    if (!actor) return;
    try {
      const successUrl = `${window.location.origin}/patient?session_id={CHECKOUT_SESSION_ID}`;
      const cancelUrl = `${window.location.origin}/patient?tab=subscription`;
      const url = await actor.createCheckoutSession(
        [
          {
            productName: "Aura Premium",
            productDescription: "Monthly premium subscription",
            priceInCents: 999n,
            quantity: 1n,
            currency: "usd",
          },
        ],
        successUrl,
        cancelUrl,
      );
      window.location.href = url;
    } catch (e) {
      toast.error(`Could not start checkout: ${String(e)}`);
    }
  }

  const isPremium = profile?.subscriptionTier === SubscriptionTier.premium;
  const upcomingAppts = appointments.filter(
    (a) =>
      a.status === AppointmentStatus.confirmed ||
      a.status === AppointmentStatus.pending,
  );

  const filteredDoctors = bookDeptFilter.trim()
    ? doctors.filter((d) =>
        specialtyLabel(d)
          .toLowerCase()
          .includes(bookDeptFilter.trim().toLowerCase()),
      )
    : doctors;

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
      id: "reports",
      label: "Medical Reports",
      icon: <FileText className="w-5 h-5" />,
    },
    {
      id: "subscription",
      label: "Subscription",
      icon: <CreditCard className="w-5 h-5" />,
    },
  ];

  if (loading || isFetching || stripeProcessing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div
          className="flex flex-col items-center gap-3"
          data-ocid="patient.loading_state"
        >
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-muted-foreground">
            {stripeProcessing ? "Processing payment…" : "Loading portal…"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <aside
        className="w-64 bg-primary text-white flex flex-col shrink-0"
        data-ocid="patient.panel"
      >
        <div className="p-6 border-b border-white/20">
          <div className="flex items-center gap-2 mb-1">
            <Activity className="w-5 h-5" />
            <span className="font-bold">Aura Standard</span>
          </div>
          <p className="text-white/60 text-xs">Patient Portal</p>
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
              data-ocid={`patient.${item.id}.tab`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-white/20">
          {isPremium && (
            <div className="flex items-center gap-2 mb-3 px-2">
              <Star className="w-4 h-4 text-yellow-300" />
              <span className="text-xs text-yellow-200 font-medium">
                Premium Member
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              clear();
              navigate({ to: "/" });
            }}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-white/70 hover:bg-white/10 hover:text-white text-sm transition-colors"
            data-ocid="patient.logout.button"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        {/* Dashboard */}
        {tab === "dashboard" && (
          <div className="p-8" data-ocid="patient.dashboard.section">
            <h1 className="text-2xl font-bold mb-1">
              Welcome back{profile ? `, ${profile.name}` : ""}!
            </h1>
            <p className="text-muted-foreground mb-8">
              Here's your health summary.
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              {[
                {
                  label: "Total Appointments",
                  value: appointments.length,
                  icon: <Calendar className="w-5 h-5" />,
                  color: "text-blue-600 bg-blue-50",
                },
                {
                  label: "Upcoming",
                  value: upcomingAppts.length,
                  icon: <Clock className="w-5 h-5" />,
                  color: "text-amber-600 bg-amber-50",
                },
                {
                  label: "Completed",
                  value: appointments.filter(
                    (a) => a.status === AppointmentStatus.completed,
                  ).length,
                  icon: <CheckCircle className="w-5 h-5" />,
                  color: "text-emerald-600 bg-emerald-50",
                },
                {
                  label: "Reports",
                  value: reports.length,
                  icon: <FileText className="w-5 h-5" />,
                  color: "text-primary bg-primary/10",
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
            <Card className="shadow-sm">
              <CardHeader>
                <CardTitle className="text-base">
                  Upcoming Appointments
                </CardTitle>
              </CardHeader>
              <CardContent>
                {upcomingAppts.length === 0 ? (
                  <p
                    className="text-muted-foreground text-sm"
                    data-ocid="patient.appointments.empty_state"
                  >
                    No upcoming appointments. Book one now!
                  </p>
                ) : (
                  <div className="space-y-3">
                    {upcomingAppts.slice(0, 5).map((a, i) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between p-3 bg-muted/30 rounded-lg"
                        data-ocid={`patient.appointments.item.${i + 1}`}
                      >
                        <div>
                          <p className="font-medium text-sm">{a.reason}</p>
                          <p className="text-xs text-muted-foreground">
                            {a.dateTime}
                          </p>
                        </div>
                        {statusBadge(a.status)}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Appointments */}
        {tab === "appointments" && (
          <div className="p-8" data-ocid="patient.appointments.section">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-2xl font-bold">My Appointments</h1>
                <p className="text-muted-foreground">
                  Manage your scheduled visits.
                </p>
              </div>
              <Button
                onClick={() => setBookOpen(true)}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
                data-ocid="patient.appointments.primary_button"
              >
                + Book Appointment
              </Button>
            </div>
            {appointments.length === 0 ? (
              <Card>
                <CardContent
                  className="py-16 text-center"
                  data-ocid="patient.appointments.empty_state"
                >
                  <Calendar className="w-12 h-12 text-muted-foreground/40 mx-auto mb-3" />
                  <p className="text-muted-foreground">
                    No appointments yet. Book your first one!
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {appointments.map((a, i) => (
                  <Card
                    key={a.id}
                    className="shadow-sm"
                    data-ocid={`patient.appointments.item.${i + 1}`}
                  >
                    <CardContent className="py-4 flex items-center justify-between">
                      <div>
                        <p className="font-semibold">{a.reason}</p>
                        <p className="text-sm text-muted-foreground">
                          {a.dateTime}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        {statusBadge(a.status)}
                        {(a.status === AppointmentStatus.pending ||
                          a.status === AppointmentStatus.confirmed) && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-red-600 border-red-200 hover:bg-red-50"
                            onClick={() => handleCancelAppointment(a.id)}
                            data-ocid={`patient.appointments.delete_button.${i + 1}`}
                          >
                            Cancel
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Medical Reports */}
        {tab === "reports" && (
          <div className="p-8" data-ocid="patient.reports.section">
            <h1 className="text-2xl font-bold mb-1">Medical Reports</h1>
            <p className="text-muted-foreground mb-6">
              {isPremium
                ? "All reports available."
                : "Upgrade to Premium to unlock all reports."}
            </p>
            {reports.length === 0 ? (
              <Card>
                <CardContent
                  className="py-16 text-center"
                  data-ocid="patient.reports.empty_state"
                >
                  <FileText className="w-12 h-12 text-muted-foreground/40 mx-auto mb-3" />
                  <p className="text-muted-foreground">
                    No medical reports yet.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {reports.map((r, i) => {
                  const isLocked = r.isPremium && !isPremium;
                  return (
                    <Card
                      key={r.id}
                      className="shadow-sm overflow-hidden"
                      data-ocid={`patient.reports.item.${i + 1}`}
                    >
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base">{r.title}</CardTitle>
                          <div className="flex items-center gap-2">
                            {r.isPremium && (
                              <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200">
                                <Star className="w-3 h-3 mr-1" />
                                Premium
                              </Badge>
                            )}
                            <span className="text-xs text-muted-foreground">
                              {new Date(
                                Number(r.dateCreated) / 1_000_000,
                              ).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          Diagnosis: {r.diagnosis}
                        </p>
                      </CardHeader>
                      <CardContent>
                        <div className="relative">
                          <div
                            className={
                              isLocked
                                ? "blur-sm pointer-events-none select-none"
                                : ""
                            }
                          >
                            <div className="space-y-2">
                              <div>
                                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                                  Report
                                </p>
                                <p className="text-sm">{r.content}</p>
                              </div>
                              <div>
                                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                                  Prescription
                                </p>
                                <p className="text-sm">{r.prescription}</p>
                              </div>
                            </div>
                          </div>
                          {isLocked && (
                            <div
                              className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white/50"
                              data-ocid="patient.reports.modal"
                            >
                              <Lock className="w-8 h-8 text-primary" />
                              <p className="font-semibold text-sm">
                                Premium Report
                              </p>
                              <Button
                                size="sm"
                                className="bg-primary text-primary-foreground hover:bg-primary/90"
                                onClick={() => setTab("subscription")}
                                data-ocid="patient.reports.secondary_button"
                              >
                                Upgrade to Premium
                              </Button>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Subscription */}
        {tab === "subscription" && (
          <div className="p-8" data-ocid="patient.subscription.section">
            <h1 className="text-2xl font-bold mb-1">Subscription</h1>
            <p className="text-muted-foreground mb-8">
              Manage your Aura Standard plan.
            </p>
            <div className="grid md:grid-cols-2 gap-6 max-w-2xl">
              {/* Free tier */}
              <Card
                className={`shadow-sm ${!isPremium ? "ring-2 ring-primary" : ""}`}
              >
                <CardHeader>
                  <CardTitle>Free Plan</CardTitle>
                  <p className="text-2xl font-bold">
                    $0
                    <span className="text-sm font-normal text-muted-foreground">
                      /mo
                    </span>
                  </p>
                </CardHeader>
                <CardContent className="space-y-2">
                  {[
                    "Book appointments",
                    "View appointment history",
                    "Basic reports only",
                  ].map((f) => (
                    <div key={f} className="flex items-center gap-2 text-sm">
                      <CheckCircle className="w-4 h-4 text-emerald-500" />
                      {f}
                    </div>
                  ))}
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <XCircle className="w-4 h-4" />
                    Premium reports locked
                  </div>
                  {!isPremium && (
                    <Badge className="mt-2 bg-primary/10 text-primary border-primary/20">
                      Current Plan
                    </Badge>
                  )}
                </CardContent>
              </Card>
              {/* Premium tier */}
              <Card
                className={`shadow-sm ${isPremium ? "ring-2 ring-primary" : ""}`}
              >
                <CardHeader>
                  <div className="flex items-center gap-2 mb-1">
                    <Star className="w-4 h-4 text-yellow-500" />
                    <CardTitle>Premium Plan</CardTitle>
                  </div>
                  <p className="text-2xl font-bold">
                    $9.99
                    <span className="text-sm font-normal text-muted-foreground">
                      /mo
                    </span>
                  </p>
                </CardHeader>
                <CardContent className="space-y-2">
                  {[
                    "Everything in Free",
                    "All premium reports",
                    "Priority support",
                    "Advanced analytics",
                  ].map((f) => (
                    <div key={f} className="flex items-center gap-2 text-sm">
                      <CheckCircle className="w-4 h-4 text-emerald-500" />
                      {f}
                    </div>
                  ))}
                  {isPremium ? (
                    <Badge className="mt-2 bg-primary/10 text-primary border-primary/20">
                      Current Plan
                    </Badge>
                  ) : (
                    <Button
                      className="w-full mt-3 bg-primary text-primary-foreground hover:bg-primary/90"
                      onClick={handleUpgrade}
                      data-ocid="patient.subscription.primary_button"
                    >
                      <Star className="w-4 h-4 mr-2" />
                      Upgrade to Premium
                    </Button>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </main>

      {/* Book Appointment Dialog */}
      <Dialog
        open={bookOpen}
        onOpenChange={(open) => {
          setBookOpen(open);
          if (!open) {
            setBookDeptFilter("");
            setBookDoctorId(null);
          }
        }}
      >
        <DialogContent data-ocid="patient.book.dialog">
          <DialogHeader>
            <DialogTitle>Book an Appointment</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {/* Department filter */}
            <div className="space-y-1">
              <Label>Department</Label>
              <Input
                placeholder="e.g. Cardiology, General Practice…"
                value={bookDeptFilter}
                onChange={(e) => {
                  const val = e.target.value;
                  setBookDeptFilter(val);
                  const matches = doctors.filter((d) =>
                    specialtyLabel(d)
                      .toLowerCase()
                      .includes(val.trim().toLowerCase()),
                  );
                  if (matches.length === 1) setBookDoctorId(matches[0].id);
                }}
                data-ocid="patient.book.dept_filter"
              />
            </div>
            <div className="space-y-2">
              <Label>Select a Doctor</Label>
              {doctors.length === 0 ? (
                <div className="text-sm text-muted-foreground py-4 text-center border rounded-lg bg-muted/20">
                  No doctors available at the moment. Please try again later.
                </div>
              ) : bookDeptFilter.trim() !== "" &&
                filteredDoctors.length === 0 ? (
                <div className="text-sm text-muted-foreground py-4 text-center border rounded-lg bg-muted/20">
                  No doctors found for &ldquo;{bookDeptFilter}&rdquo;. Try a
                  different department name.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2 max-h-64 overflow-y-auto pr-1">
                  {filteredDoctors.map((d, i) => {
                    const availKey = (() => {
                      const a = d.profile.availability;
                      if (typeof a === "string") {
                        if (a === "available") return "available";
                        if (a === "busy") return "busy";
                        return "unavailable";
                      }
                      const obj = a as unknown as Record<string, null>;
                      if ("available" in obj) return "available";
                      if ("busy" in obj) return "busy";
                      return "unavailable";
                    })();
                    const isSelected =
                      bookDoctorId?.toString() === d.id.toString();
                    return (
                      <button
                        key={d.id.toString()}
                        type="button"
                        data-ocid={`patient.book.doctor.item.${i + 1}`}
                        onClick={() => setBookDoctorId(d.id)}
                        className={`w-full text-left p-3 rounded-lg border-2 transition-all ${
                          isSelected
                            ? "border-primary bg-primary/5"
                            : "border-border bg-card hover:border-primary/40 hover:bg-muted/30"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-sm">
                              {d.profile.name}
                            </p>
                            <Badge className="mt-1 text-xs bg-primary/10 text-primary border-primary/20">
                              {specialtyDisplay(d)}
                            </Badge>
                            {d.profile.bio && (
                              <p className="text-xs text-muted-foreground mt-1 truncate">
                                {d.profile.bio}
                              </p>
                            )}
                            {d.profile.yearsOfExperience !== undefined && (
                              <p className="text-xs text-muted-foreground">
                                {String(d.profile.yearsOfExperience)} yrs
                                experience
                              </p>
                            )}
                          </div>
                          <Badge
                            className={`shrink-0 ${
                              availKey === "available"
                                ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                                : availKey === "busy"
                                  ? "bg-amber-100 text-amber-700 border-amber-200"
                                  : "bg-gray-100 text-gray-500 border-gray-200"
                            }`}
                          >
                            {availKey === "available"
                              ? "Available"
                              : availKey === "busy"
                                ? "Busy"
                                : "Unavailable"}
                          </Badge>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <div className="space-y-1">
              <Label>Date &amp; Time</Label>
              <Input
                type="datetime-local"
                value={bookDateTime}
                onChange={(e) => setBookDateTime(e.target.value)}
                data-ocid="patient.book.input"
              />
            </div>
            <div className="space-y-1">
              <Label>Reason for Visit</Label>
              <Textarea
                value={bookReason}
                onChange={(e) => setBookReason(e.target.value)}
                placeholder="Describe your symptoms or reason…"
                rows={3}
                data-ocid="patient.book.textarea"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setBookOpen(false);
                setBookDeptFilter("");
                setBookDoctorId(null);
              }}
              data-ocid="patient.book.cancel_button"
            >
              Cancel
            </Button>
            <Button
              className="bg-primary text-primary-foreground hover:bg-primary/90"
              onClick={handleBookAppointment}
              disabled={
                booking || !bookDoctorId || !bookDateTime || !bookReason
              }
              data-ocid="patient.book.confirm_button"
            >
              {booking ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : null}
              Book Appointment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
