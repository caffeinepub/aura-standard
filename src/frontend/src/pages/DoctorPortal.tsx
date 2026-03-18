import {
  type Appointment,
  AppointmentStatus,
  AvailabilityStatus,
  type DoctorProfile,
  DoctorSpecialty,
  type MedicalReport,
  type PatientProfile,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useActor } from "@/hooks/useActor";
import { useInternetIdentity } from "@/hooks/useInternetIdentity";
import { useNavigate } from "@tanstack/react-router";
import {
  Activity,
  Calendar,
  CheckCircle,
  Clock,
  FileText,
  Loader2,
  LogOut,
  MessageSquare,
  Phone,
  Star,
  User,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

type Tab =
  | "dashboard"
  | "queue"
  | "reports"
  | "patients"
  | "reviews"
  | "profile";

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

const STAR_POSITIONS = [1, 2, 3, 4, 5] as const;

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {STAR_POSITIONS.map((pos) => (
        <Star
          key={pos}
          className={`w-4 h-4 ${
            pos <= rating
              ? "fill-amber-400 text-amber-400"
              : "fill-gray-200 text-gray-200"
          }`}
        />
      ))}
    </div>
  );
}

// Sample reviews for demo purposes
const SAMPLE_REVIEWS = [
  {
    id: "r1",
    rating: 5,
    comment:
      "Dr. was incredibly thorough and attentive. Explained everything clearly and made me feel at ease. Highly recommended!",
    date: "March 12, 2026",
  },
  {
    id: "r2",
    rating: 4,
    comment:
      "Very professional and knowledgeable. The consultation was detailed and helpful. Only minor wait time.",
    date: "March 8, 2026",
  },
  {
    id: "r3",
    rating: 5,
    comment:
      "Exceptional care. The doctor listened patiently and provided a comprehensive treatment plan.",
    date: "February 28, 2026",
  },
  {
    id: "r4",
    rating: 4,
    comment:
      "Great experience overall. Very friendly staff and the doctor was well-prepared with my case history.",
    date: "February 20, 2026",
  },
  {
    id: "r5",
    rating: 3,
    comment:
      "Good consultation but felt a bit rushed. Would appreciate more time to discuss concerns.",
    date: "February 14, 2026",
  },
];

export default function DoctorPortal() {
  const navigate = useNavigate();
  const { identity, clear } = useInternetIdentity();
  const { actor, isFetching } = useActor();

  const [tab, setTab] = useState<Tab>("dashboard");
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [reports, setReports] = useState<MedicalReport[]>([]);
  const [profile, setProfile] = useState<DoctorProfile | null>(null);
  const [patients, setPatients] = useState<PatientProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [available, setAvailable] = useState(true);

  // Create report modal
  const [reportOpen, setReportOpen] = useState(false);
  const [repApptId, setRepApptId] = useState("");
  const [repTitle, setRepTitle] = useState("");
  const [repContent, setRepContent] = useState("");
  const [repDiagnosis, setRepDiagnosis] = useState("");
  const [repPrescription, setRepPrescription] = useState("");
  const [repSubmitting, setRepSubmitting] = useState(false);

  // Profile edit
  const [editBio, setEditBio] = useState("");
  const [editClinic, setEditClinic] = useState("");
  const [editYears, setEditYears] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);

  useEffect(() => {
    if (!identity) {
      navigate({ to: "/auth" });
      return;
    }
    if (isFetching || !actor) return;
    void loadData();
  }, [identity, actor, isFetching, navigate]);

  async function loadData() {
    if (!actor || !identity) return;
    setLoading(true);
    try {
      let prof: DoctorProfile | null = null;
      try {
        prof = await actor.getDoctorProfile(identity.getPrincipal());
      } catch {
        toast.error("Please register as a doctor first.");
        navigate({ to: "/auth" });
        return;
      }
      const [appts, reps] = await Promise.all([
        actor.getMyAppointments(),
        actor.getMyMedicalReports(),
      ]);
      setAppointments(appts);
      setReports(reps);
      setProfile(prof);
      const availKey =
        typeof prof.availability === "string"
          ? prof.availability
          : (Object.keys(prof.availability as Record<string, null>)[0] ??
            "unavailable");
      setAvailable(availKey === "available");
      setEditBio(prof.bio ?? "");
      setEditClinic(prof.clinicAddress ?? "");
      setEditYears(
        prof.yearsOfExperience ? String(prof.yearsOfExperience) : "",
      );

      // Fetch unique patients from appointments
      const patientMap = new Map<string, (typeof appts)[0]["patientId"]>();
      for (const appt of appts) {
        const key = appt.patientId.toString();
        if (!patientMap.has(key)) patientMap.set(key, appt.patientId);
      }
      const patientProfiles = await Promise.all(
        [...patientMap.values()].map((pid) =>
          actor.getPatientProfile(pid).catch(() => null),
        ),
      );
      setPatients(
        patientProfiles.filter((p): p is PatientProfile => p !== null),
      );
    } catch (e) {
      toast.error(`Failed to load: ${String(e)}`);
    } finally {
      setLoading(false);
    }
  }

  async function handleAvailabilityToggle(val: boolean) {
    if (!actor) return;
    setAvailable(val);
    try {
      await actor.updateDoctorAvailability(
        val ? AvailabilityStatus.available : AvailabilityStatus.busy,
      );
      toast.success(val ? "You are now available." : "Set to busy.");
    } catch (e) {
      toast.error(`Failed: ${String(e)}`);
      setAvailable(!val);
    }
  }

  async function handleConfirm(id: string) {
    if (!actor) return;
    try {
      await actor.confirmAppointment(id);
      toast.success("Appointment confirmed.");
      void loadData();
    } catch (e) {
      toast.error(String(e));
    }
  }

  async function handleComplete(id: string) {
    if (!actor) return;
    try {
      await actor.completeAppointment(id);
      toast.success("Appointment completed.");
      void loadData();
    } catch (e) {
      toast.error(String(e));
    }
  }

  async function handleCreateReport() {
    if (!actor) return;
    setRepSubmitting(true);
    try {
      await actor.createMedicalReport(
        repApptId,
        repTitle,
        repContent,
        repDiagnosis,
        repPrescription,
      );
      toast.success("Report created.");
      setReportOpen(false);
      setRepApptId("");
      setRepTitle("");
      setRepContent("");
      setRepDiagnosis("");
      setRepPrescription("");
      void loadData();
    } catch (e) {
      toast.error(`Failed: ${String(e)}`);
    } finally {
      setRepSubmitting(false);
    }
  }

  async function handleProfileSave() {
    if (!actor || !profile) return;
    setProfileSaving(true);
    try {
      const updatedProfile = {
        ...profile,
        bio: editBio || undefined,
        clinicAddress: editClinic || undefined,
        yearsOfExperience: editYears ? BigInt(editYears) : undefined,
      };
      const rawActorD = actor as any;
      if (typeof rawActorD.updateDoctorProfile === "function") {
        await rawActorD.updateDoctorProfile(updatedProfile);
      } else {
        try {
          await actor.registerDoctor(updatedProfile);
        } catch (regErr) {
          const errMsg = String(regErr);
          if (!errMsg.includes("already registered")) throw regErr;
        }
      }
      toast.success("Profile updated.");
      void loadData();
    } catch (e) {
      toast.error(`Failed: ${String(e)}`);
    } finally {
      setProfileSaving(false);
    }
  }

  const queue = appointments.filter(
    (a) =>
      a.status === AppointmentStatus.pending ||
      a.status === AppointmentStatus.confirmed,
  );

  const avgRating =
    SAMPLE_REVIEWS.reduce((sum, r) => sum + r.rating, 0) /
    SAMPLE_REVIEWS.length;

  const navItems: { id: Tab; label: string; icon: React.ReactNode }[] = [
    {
      id: "dashboard",
      label: "Dashboard",
      icon: <Activity className="w-5 h-5" />,
    },
    {
      id: "queue",
      label: "Patient Queue",
      icon: <Users className="w-5 h-5" />,
    },
    { id: "reports", label: "Reports", icon: <FileText className="w-5 h-5" /> },
    {
      id: "patients",
      label: "My Patients",
      icon: <User className="w-5 h-5" />,
    },
    { id: "reviews", label: "Reviews", icon: <Star className="w-5 h-5" /> },
    { id: "profile", label: "My Profile", icon: <User className="w-5 h-5" /> },
  ];

  if (loading || isFetching) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2
          className="w-8 h-8 animate-spin text-primary"
          data-ocid="doctor.loading_state"
        />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <aside
        className="w-64 bg-primary text-white flex flex-col shrink-0"
        data-ocid="doctor.panel"
      >
        <div className="p-6 border-b border-white/20">
          <div className="flex items-center gap-2 mb-1">
            <Activity className="w-5 h-5" />
            <span className="font-bold">Aura Standard</span>
          </div>
          <p className="text-white/60 text-xs">Doctor Portal</p>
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
              data-ocid={`doctor.${item.id}.tab`}
            >
              {item.icon}
              {item.label}
              {item.id === "queue" && queue.length > 0 && (
                <span className="ml-auto bg-white text-primary text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                  {queue.length}
                </span>
              )}
              {item.id === "reviews" && (
                <span className="ml-auto bg-amber-400 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                  {SAMPLE_REVIEWS.length}
                </span>
              )}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-white/20">
          <div className="flex items-center justify-between px-2 mb-3">
            <span className="text-white/70 text-xs">Available</span>
            <Switch
              checked={available}
              onCheckedChange={handleAvailabilityToggle}
              data-ocid="doctor.availability.switch"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              clear();
              navigate({ to: "/" });
            }}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-white/70 hover:bg-white/10 hover:text-white text-sm transition-colors"
            data-ocid="doctor.logout.button"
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
          <div className="p-8" data-ocid="doctor.dashboard.section">
            <h1 className="text-2xl font-bold mb-1">
              Welcome, Dr. {profile?.name ?? "…"}!
            </h1>
            <p className="text-muted-foreground mb-8">
              Specialty:{" "}
              {profile
                ? typeof profile.specialty === "string"
                  ? profile.specialty
                  : (Object.keys(
                      profile.specialty as Record<string, null>,
                    )[0] ?? "")
                : ""}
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
                  label: "In Queue",
                  value: queue.length,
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
                  label: "Reports Written",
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
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">
                    Availability Status
                  </CardTitle>
                  <Badge
                    className={
                      available
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-gray-100 text-gray-600"
                    }
                  >
                    {available ? "Available" : "Busy"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  {available
                    ? "You are currently accepting new appointments."
                    : "You are currently marked as busy. Toggle the switch to accept appointments."}
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Patient Queue */}
        {tab === "queue" && (
          <div className="p-8" data-ocid="doctor.queue.section">
            <h1 className="text-2xl font-bold mb-1">Patient Queue</h1>
            <p className="text-muted-foreground mb-6">
              Manage today's appointments.
            </p>
            {queue.length === 0 ? (
              <Card>
                <CardContent
                  className="py-16 text-center"
                  data-ocid="doctor.queue.empty_state"
                >
                  <Users className="w-12 h-12 text-muted-foreground/40 mx-auto mb-3" />
                  <p className="text-muted-foreground">No patients in queue.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {queue.map((a, i) => (
                  <Card
                    key={a.id}
                    className="shadow-sm"
                    data-ocid={`doctor.queue.item.${i + 1}`}
                  >
                    <CardContent className="py-4 flex items-center justify-between">
                      <div>
                        <p className="font-semibold">{a.reason}</p>
                        <p className="text-sm text-muted-foreground">
                          {a.dateTime}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Patient: {a.patientId.toString().slice(0, 16)}…
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {statusBadge(a.status)}
                        {a.status === AppointmentStatus.pending && (
                          <Button
                            size="sm"
                            className="bg-blue-600 text-white hover:bg-blue-700"
                            onClick={() => handleConfirm(a.id)}
                            data-ocid={`doctor.queue.secondary_button.${i + 1}`}
                          >
                            Confirm
                          </Button>
                        )}
                        {a.status === AppointmentStatus.confirmed && (
                          <Button
                            size="sm"
                            className="bg-emerald-600 text-white hover:bg-emerald-700"
                            onClick={() => handleComplete(a.id)}
                            data-ocid={`doctor.queue.primary_button.${i + 1}`}
                          >
                            Complete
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

        {/* Reports */}
        {tab === "reports" && (
          <div className="p-8" data-ocid="doctor.reports.section">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-2xl font-bold">Medical Reports</h1>
                <p className="text-muted-foreground">
                  Reports you've authored.
                </p>
              </div>
              <Button
                className="bg-primary text-primary-foreground hover:bg-primary/90"
                onClick={() => setReportOpen(true)}
                data-ocid="doctor.reports.primary_button"
              >
                + Create Report
              </Button>
            </div>
            {reports.length === 0 ? (
              <Card>
                <CardContent
                  className="py-16 text-center"
                  data-ocid="doctor.reports.empty_state"
                >
                  <FileText className="w-12 h-12 text-muted-foreground/40 mx-auto mb-3" />
                  <p className="text-muted-foreground">
                    No reports written yet.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {reports.map((r, i) => (
                  <Card
                    key={r.id}
                    className="shadow-sm"
                    data-ocid={`doctor.reports.item.${i + 1}`}
                  >
                    <CardContent className="py-4">
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-semibold">{r.title}</p>
                        <span className="text-xs text-muted-foreground">
                          {new Date(
                            Number(r.dateCreated) / 1_000_000,
                          ).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Diagnosis: {r.diagnosis}
                      </p>
                      <p className="text-sm mt-1">{r.content.slice(0, 120)}…</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* My Patients */}
        {tab === "patients" && (
          <div className="p-8" data-ocid="doctor.patients.section">
            <h1 className="text-2xl font-bold mb-1">My Patients</h1>
            <p className="text-muted-foreground mb-6">
              Patients who have had appointments with you.
            </p>
            {patients.length === 0 ? (
              <Card>
                <CardContent
                  className="py-16 text-center"
                  data-ocid="doctor.patients.empty_state"
                >
                  <Users className="w-12 h-12 text-muted-foreground/40 mx-auto mb-3" />
                  <p className="text-muted-foreground">No patients yet.</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Patients will appear here once they book appointments with
                    you.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {patients.map((p, i) => (
                  <Card
                    key={`${p.name}-${i}`}
                    className="shadow-sm hover:shadow-md transition-shadow"
                    data-ocid={`doctor.patients.item.${i + 1}`}
                  >
                    <CardContent className="pt-5">
                      <div className="flex items-start justify-between mb-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                          {p.name.charAt(0).toUpperCase()}
                        </div>
                        <Badge
                          className={
                            p.gender.toLowerCase() === "female"
                              ? "bg-pink-100 text-pink-700 border-pink-200"
                              : "bg-blue-100 text-blue-700 border-blue-200"
                          }
                        >
                          {p.gender}
                        </Badge>
                      </div>
                      <p className="font-semibold text-base mb-1">{p.name}</p>
                      <div className="flex items-center gap-1.5 text-sm text-muted-foreground mb-1">
                        <Phone className="w-3.5 h-3.5" />
                        <span>{p.phoneNumber}</span>
                      </div>
                      <p className="text-xs text-muted-foreground mb-2">
                        DOB: {p.dateOfBirth}
                      </p>
                      {p.insuranceProvider ? (
                        <Badge variant="outline" className="text-xs mb-2">
                          {p.insuranceProvider}
                        </Badge>
                      ) : (
                        <p className="text-xs text-muted-foreground/70 mb-2 italic">
                          No insurance on file
                        </p>
                      )}
                      {p.medicalHistory && (
                        <p className="text-xs text-muted-foreground border-t pt-2 mt-2 line-clamp-2">
                          {p.medicalHistory.slice(0, 80)}
                          {p.medicalHistory.length > 80 ? "…" : ""}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Reviews */}
        {tab === "reviews" && (
          <div className="p-8" data-ocid="doctor.reviews.section">
            <h1 className="text-2xl font-bold mb-1">Patient Reviews</h1>
            <p className="text-muted-foreground mb-6">
              Feedback from your patients.
            </p>

            {/* Summary bar */}
            <Card className="mb-6 shadow-sm">
              <CardContent className="py-5">
                <div className="flex items-center gap-6">
                  <div className="text-center">
                    <div className="text-4xl font-bold text-primary">
                      {avgRating.toFixed(1)}
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      out of 5
                    </div>
                  </div>
                  <div className="border-l pl-6">
                    <StarRating rating={Math.round(avgRating)} />
                    <p className="text-sm text-muted-foreground mt-1">
                      Based on {SAMPLE_REVIEWS.length} reviews
                    </p>
                    <div className="mt-2 space-y-1">
                      {[5, 4, 3, 2, 1].map((star) => {
                        const count = SAMPLE_REVIEWS.filter(
                          (r) => r.rating === star,
                        ).length;
                        const pct = (count / SAMPLE_REVIEWS.length) * 100;
                        return (
                          <div
                            key={star}
                            className="flex items-center gap-2 text-xs"
                          >
                            <span className="w-3 text-muted-foreground">
                              {star}
                            </span>
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            <div className="w-32 bg-gray-100 rounded-full h-1.5">
                              <div
                                className="bg-amber-400 h-1.5 rounded-full"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="text-muted-foreground">
                              {count}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="space-y-3">
              {SAMPLE_REVIEWS.map((review, i) => (
                <Card
                  key={review.id}
                  className="shadow-sm"
                  data-ocid={`doctor.reviews.item.${i + 1}`}
                >
                  <CardContent className="py-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                          <User className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">
                            Anonymous Patient
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {review.date}
                          </p>
                        </div>
                      </div>
                      <StarRating rating={review.rating} />
                    </div>
                    <p className="text-sm text-muted-foreground pl-11">
                      {review.comment}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Profile */}
        {tab === "profile" && (
          <div className="p-8 max-w-2xl" data-ocid="doctor.profile.section">
            <h1 className="text-2xl font-bold mb-1">My Profile</h1>
            <p className="text-muted-foreground mb-6">
              Update your professional information.
            </p>
            {profile && (
              <Card className="shadow-sm">
                <CardContent className="pt-6 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs text-muted-foreground">
                        Name
                      </Label>
                      <p className="font-medium">{profile.name}</p>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">
                        Email
                      </Label>
                      <p className="font-medium">{profile.email}</p>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">
                        Specialty
                      </Label>
                      <p className="font-medium capitalize">
                        {typeof profile.specialty === "string"
                          ? profile.specialty
                          : (Object.keys(
                              profile.specialty as Record<string, null>,
                            )[0] ?? "")}
                      </p>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">
                        License
                      </Label>
                      <p className="font-medium">{profile.licenseNumber}</p>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label>Years of Experience</Label>
                    <Input
                      type="number"
                      value={editYears}
                      onChange={(e) => setEditYears(e.target.value)}
                      data-ocid="doctor.profile.input"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Clinic Address</Label>
                    <Input
                      value={editClinic}
                      onChange={(e) => setEditClinic(e.target.value)}
                      data-ocid="doctor.profile.input"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Bio</Label>
                    <Textarea
                      value={editBio}
                      onChange={(e) => setEditBio(e.target.value)}
                      rows={4}
                      data-ocid="doctor.profile.textarea"
                    />
                  </div>
                  <Button
                    className="bg-primary text-primary-foreground hover:bg-primary/90"
                    onClick={handleProfileSave}
                    disabled={profileSaving}
                    data-ocid="doctor.profile.save_button"
                  >
                    {profileSaving ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : null}
                    Save Changes
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </main>

      {/* Create Report Dialog */}
      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent className="max-w-lg" data-ocid="doctor.report.dialog">
          <DialogHeader>
            <DialogTitle>Create Medical Report</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label>Appointment ID</Label>
              <Input
                value={repApptId}
                onChange={(e) => setRepApptId(e.target.value)}
                placeholder="Appointment ID"
                data-ocid="doctor.report.input"
              />
            </div>
            <div className="space-y-1">
              <Label>Report Title</Label>
              <Input
                value={repTitle}
                onChange={(e) => setRepTitle(e.target.value)}
                placeholder="e.g. Post-Consultation Summary"
                data-ocid="doctor.report.input"
              />
            </div>
            <div className="space-y-1">
              <Label>Diagnosis</Label>
              <Input
                value={repDiagnosis}
                onChange={(e) => setRepDiagnosis(e.target.value)}
                placeholder="Primary diagnosis"
                data-ocid="doctor.report.input"
              />
            </div>
            <div className="space-y-1">
              <Label>Report Content</Label>
              <Textarea
                value={repContent}
                onChange={(e) => setRepContent(e.target.value)}
                placeholder="Clinical findings, observations…"
                rows={3}
                data-ocid="doctor.report.textarea"
              />
            </div>
            <div className="space-y-1">
              <Label>Prescription</Label>
              <Textarea
                value={repPrescription}
                onChange={(e) => setRepPrescription(e.target.value)}
                placeholder="Medications, dosage, instructions…"
                rows={2}
                data-ocid="doctor.report.textarea"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setReportOpen(false)}
              data-ocid="doctor.report.cancel_button"
            >
              Cancel
            </Button>
            <Button
              className="bg-primary text-primary-foreground hover:bg-primary/90"
              onClick={handleCreateReport}
              disabled={
                repSubmitting ||
                !repApptId ||
                !repTitle ||
                !repDiagnosis ||
                !repContent
              }
              data-ocid="doctor.report.confirm_button"
            >
              {repSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : null}
              Create Report
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
