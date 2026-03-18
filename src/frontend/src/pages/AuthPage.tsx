import {
  AvailabilityStatus,
  DoctorSpecialty,
  SubscriptionTier,
  Variant_patient_admin_doctor,
} from "@/backend";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useActor } from "@/hooks/useActor";
import { useInternetIdentity } from "@/hooks/useInternetIdentity";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  Activity,
  BarChart2,
  Loader2,
  ShieldCheck,
  Stethoscope,
  User,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

type RegistrationRole = "patient" | "doctor" | "admin";

export default function AuthPage() {
  const navigate = useNavigate();
  const { login, identity, isLoggingIn, isInitializing } =
    useInternetIdentity();
  const { actor, isFetching } = useActor();

  const [phase, setPhase] = useState<"login" | "register" | "loading">("login");
  const [role, setRole] = useState<RegistrationRole>("patient");
  const [submitting, setSubmitting] = useState(false);

  // Patient fields
  const [patName, setPatName] = useState("");
  const [patEmail, setPatEmail] = useState("");
  const [patDob, setPatDob] = useState("");
  const [patGender, setPatGender] = useState("");
  const [patPhone, setPatPhone] = useState("");
  const [patAddress, setPatAddress] = useState("");
  const [patInsurance, setPatInsurance] = useState("");

  // Doctor fields
  const [docName, setDocName] = useState("");
  const [docEmail, setDocEmail] = useState("");
  const [docSpecialty, setDocSpecialty] = useState<DoctorSpecialty>(
    DoctorSpecialty.general,
  );
  const [docLicense, setDocLicense] = useState("");
  const [docPhone, setDocPhone] = useState("");
  const [docBio, setDocBio] = useState("");
  const [docYears, setDocYears] = useState("");
  const [docClinic, setDocClinic] = useState("");

  useEffect(() => {
    if (!identity || isFetching || !actor) return;
    void (async () => {
      setPhase("loading");
      try {
        const profile = await actor.getCallerUserProfile();
        if (!profile) {
          setPhase("register");
          return;
        }
        if (profile.userType === Variant_patient_admin_doctor.patient)
          navigate({ to: "/patient" });
        else if (profile.userType === Variant_patient_admin_doctor.doctor)
          navigate({ to: "/doctor" });
        else if (profile.userType === Variant_patient_admin_doctor.admin)
          navigate({ to: "/admin" });
        else setPhase("register");
      } catch {
        setPhase("register");
      }
    })();
  }, [identity, actor, isFetching, navigate]);

  async function handlePatientRegister() {
    if (!actor) return;
    setSubmitting(true);
    try {
      await actor.registerPatient({
        name: patName,
        email: patEmail,
        dateOfBirth: patDob,
        gender: patGender,
        phoneNumber: patPhone,
        subscriptionTier: SubscriptionTier.free,
        address: patAddress || undefined,
        insuranceProvider: patInsurance || undefined,
        medicalHistory: undefined,
        emergencyContact: undefined,
      });
      toast.success("Patient profile created!");
      navigate({ to: "/patient" });
    } catch (e) {
      toast.error(`Registration failed: ${String(e)}`);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDoctorRegister() {
    if (!actor) return;
    setSubmitting(true);
    try {
      await actor.registerDoctor({
        name: docName,
        email: docEmail,
        specialty: docSpecialty,
        availability: AvailabilityStatus.available,
        licenseNumber: docLicense,
        phoneNumber: docPhone,
        bio: docBio || undefined,
        yearsOfExperience: docYears ? BigInt(docYears) : undefined,
        clinicAddress: docClinic || undefined,
      });
      toast.success("Doctor profile created!");
      navigate({ to: "/doctor" });
    } catch (e) {
      toast.error(`Registration failed: ${String(e)}`);
    } finally {
      setSubmitting(false);
    }
  }

  if (phase === "loading" || isInitializing || isFetching) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div
          className="flex flex-col items-center gap-3"
          data-ocid="auth.loading_state"
        >
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading your profile…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left panel */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 bg-primary p-12 text-white">
        <div className="flex items-center gap-2">
          <Activity className="w-6 h-6" />
          <span className="text-xl font-bold">Aura Standard</span>
        </div>
        <div>
          <h2 className="text-4xl font-bold mb-4 leading-tight">
            Healthcare,
            <br />
            Reimagined.
          </h2>
          <p className="text-white/70 text-lg">
            One platform connecting patients, doctors, and administrators for
            seamless care delivery.
          </p>
          <div className="mt-10 space-y-4">
            {[
              "Secure Identity Login",
              "Role-Based Portals",
              "Premium Medical Reports",
            ].map((item) => (
              <div key={item} className="flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-white/70" />
                <span className="text-white/80">{item}</span>
              </div>
            ))}
          </div>
        </div>
        <p className="text-white/40 text-sm">
          © {new Date().getFullYear()} Aura Standard
        </p>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-8">
        {phase === "login" ? (
          <Card className="w-full max-w-md shadow-sm" data-ocid="auth.card">
            <CardHeader className="text-center">
              <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Activity className="w-8 h-8 text-primary" />
              </div>
              <CardTitle className="text-2xl">
                Welcome to Aura Standard
              </CardTitle>
              <CardDescription>
                Sign in with your Internet Identity to continue
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                onClick={login}
                disabled={isLoggingIn}
                data-ocid="auth.primary_button"
              >
                {isLoggingIn ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : null}
                {isLoggingIn ? "Connecting…" : "Sign In with Internet Identity"}
              </Button>
              <p className="text-center text-sm text-muted-foreground">
                New here? Sign in and create your profile to get started.
              </p>
              <div className="text-center">
                <Link to="/" className="text-sm text-primary hover:underline">
                  ← Back to Home
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="w-full max-w-2xl" data-ocid="auth.modal">
            <div className="mb-6">
              <h2 className="text-2xl font-bold">Complete Your Profile</h2>
              <p className="text-muted-foreground">
                Tell us your role to set up your portal.
              </p>
            </div>

            {/* Role selector */}
            <div className="grid grid-cols-3 gap-4 mb-8">
              <button
                type="button"
                onClick={() => setRole("patient")}
                className={`p-4 rounded-xl border-2 text-left transition-all ${
                  role === "patient"
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/40"
                }`}
                data-ocid="auth.radio"
              >
                <User
                  className={`w-6 h-6 mb-2 ${
                    role === "patient"
                      ? "text-primary"
                      : "text-muted-foreground"
                  }`}
                />
                <div className="font-semibold">Patient</div>
                <div className="text-xs text-muted-foreground">
                  Book appointments & view reports
                </div>
              </button>
              <button
                type="button"
                onClick={() => setRole("doctor")}
                className={`p-4 rounded-xl border-2 text-left transition-all ${
                  role === "doctor"
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/40"
                }`}
                data-ocid="auth.radio"
              >
                <Stethoscope
                  className={`w-6 h-6 mb-2 ${
                    role === "doctor" ? "text-primary" : "text-muted-foreground"
                  }`}
                />
                <div className="font-semibold">Doctor</div>
                <div className="text-xs text-muted-foreground">
                  Manage patients & create reports
                </div>
              </button>
              <button
                type="button"
                onClick={() => setRole("admin")}
                className={`p-4 rounded-xl border-2 text-left transition-all ${
                  role === "admin"
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/40"
                }`}
                data-ocid="auth.radio"
              >
                <BarChart2
                  className={`w-6 h-6 mb-2 ${
                    role === "admin" ? "text-primary" : "text-muted-foreground"
                  }`}
                />
                <div className="font-semibold">Admin</div>
                <div className="text-xs text-muted-foreground">
                  Hospital operations & finance
                </div>
              </button>
            </div>

            {role === "admin" ? (
              <Card>
                <CardHeader>
                  <CardTitle>Admin Portal Access</CardTitle>
                  <CardDescription>
                    Administrative access is restricted to verified hospital
                    staff.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="flex items-start gap-4 p-4 bg-blue-50 rounded-xl border border-blue-100">
                    <ShieldCheck className="w-6 h-6 text-blue-600 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-blue-800">
                      Sign in with Internet Identity to access the Admin Portal.
                      Your account will be verified for admin privileges before
                      access is granted.
                    </p>
                  </div>
                  <Link to="/admin">
                    <Button
                      className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                      data-ocid="auth.primary_button"
                    >
                      <BarChart2 className="w-4 h-4 mr-2" />
                      Go to Admin Portal
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ) : role === "patient" ? (
              <Card>
                <CardHeader>
                  <CardTitle>Patient Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <Label>Full Name *</Label>
                      <Input
                        value={patName}
                        onChange={(e) => setPatName(e.target.value)}
                        placeholder="Jane Doe"
                        data-ocid="auth.input"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Email *</Label>
                      <Input
                        type="email"
                        value={patEmail}
                        onChange={(e) => setPatEmail(e.target.value)}
                        placeholder="jane@example.com"
                        data-ocid="auth.input"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Date of Birth *</Label>
                      <Input
                        type="date"
                        value={patDob}
                        onChange={(e) => setPatDob(e.target.value)}
                        data-ocid="auth.input"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Gender *</Label>
                      <Select value={patGender} onValueChange={setPatGender}>
                        <SelectTrigger data-ocid="auth.select">
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="male">Male</SelectItem>
                          <SelectItem value="female">Female</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label>Phone *</Label>
                      <Input
                        value={patPhone}
                        onChange={(e) => setPatPhone(e.target.value)}
                        placeholder="+1 555 0100"
                        data-ocid="auth.input"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Insurance Provider</Label>
                      <Input
                        value={patInsurance}
                        onChange={(e) => setPatInsurance(e.target.value)}
                        placeholder="Blue Cross"
                        data-ocid="auth.input"
                      />
                    </div>
                    <div className="col-span-2 space-y-1">
                      <Label>Address</Label>
                      <Input
                        value={patAddress}
                        onChange={(e) => setPatAddress(e.target.value)}
                        placeholder="123 Main St, City"
                        data-ocid="auth.input"
                      />
                    </div>
                  </div>
                  <Button
                    className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                    onClick={handlePatientRegister}
                    disabled={
                      submitting ||
                      !patName ||
                      !patEmail ||
                      !patDob ||
                      !patGender ||
                      !patPhone
                    }
                    data-ocid="auth.submit_button"
                  >
                    {submitting ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : null}
                    Create Patient Profile
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle>Doctor Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <Label>Full Name *</Label>
                      <Input
                        value={docName}
                        onChange={(e) => setDocName(e.target.value)}
                        placeholder="Dr. Smith"
                        data-ocid="auth.input"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Email *</Label>
                      <Input
                        type="email"
                        value={docEmail}
                        onChange={(e) => setDocEmail(e.target.value)}
                        placeholder="dr.smith@clinic.com"
                        data-ocid="auth.input"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Specialty *</Label>
                      <Select
                        value={docSpecialty}
                        onValueChange={(v) =>
                          setDocSpecialty(v as DoctorSpecialty)
                        }
                      >
                        <SelectTrigger data-ocid="auth.select">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={DoctorSpecialty.general}>
                            General Practice
                          </SelectItem>
                          <SelectItem value={DoctorSpecialty.cardiology}>
                            Cardiology
                          </SelectItem>
                          <SelectItem value={DoctorSpecialty.dermatology}>
                            Dermatology
                          </SelectItem>
                          <SelectItem value={DoctorSpecialty.neurology}>
                            Neurology
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label>License Number *</Label>
                      <Input
                        value={docLicense}
                        onChange={(e) => setDocLicense(e.target.value)}
                        placeholder="MD-123456"
                        data-ocid="auth.input"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Phone *</Label>
                      <Input
                        value={docPhone}
                        onChange={(e) => setDocPhone(e.target.value)}
                        placeholder="+1 555 0200"
                        data-ocid="auth.input"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Years of Experience</Label>
                      <Input
                        type="number"
                        value={docYears}
                        onChange={(e) => setDocYears(e.target.value)}
                        placeholder="10"
                        data-ocid="auth.input"
                      />
                    </div>
                    <div className="col-span-2 space-y-1">
                      <Label>Clinic Address</Label>
                      <Input
                        value={docClinic}
                        onChange={(e) => setDocClinic(e.target.value)}
                        placeholder="456 Health Ave"
                        data-ocid="auth.input"
                      />
                    </div>
                    <div className="col-span-2 space-y-1">
                      <Label>Bio</Label>
                      <Textarea
                        value={docBio}
                        onChange={(e) => setDocBio(e.target.value)}
                        placeholder="Brief professional bio…"
                        rows={3}
                        data-ocid="auth.textarea"
                      />
                    </div>
                  </div>
                  <Button
                    className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                    onClick={handleDoctorRegister}
                    disabled={
                      submitting ||
                      !docName ||
                      !docEmail ||
                      !docLicense ||
                      !docPhone
                    }
                    data-ocid="auth.submit_button"
                  >
                    {submitting ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : null}
                    Create Doctor Profile
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
