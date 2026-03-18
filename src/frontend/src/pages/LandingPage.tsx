import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "@tanstack/react-router";
import {
  Activity,
  BarChart2,
  Calendar,
  ChevronRight,
  FileText,
  Heart,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { motion } from "motion/react";

const features = [
  {
    icon: Heart,
    title: "Patient Portal",
    description:
      "Book appointments, view medical reports, manage your health journey, and upgrade to premium for full report access.",
    items: [
      "Appointment Booking",
      "Medical Records",
      "Premium Reports",
      "Subscription Management",
    ],
    color: "bg-rose-50 text-rose-600",
    link: "/auth",
  },
  {
    icon: Stethoscope,
    title: "Doctor Portal",
    description:
      "Manage your patient queue, create detailed medical reports, update availability, and track your practice.",
    items: [
      "Patient Queue",
      "Report Creation",
      "Availability Control",
      "Clinical Dashboard",
    ],
    color: "bg-teal-50 text-teal-600",
    link: "/auth",
  },
  {
    icon: BarChart2,
    title: "Admin Portal",
    description:
      "Full operational control — manage appointments, doctors, patients, inventory, and financial analytics.",
    items: [
      "Financial Analytics",
      "Inventory Management",
      "Staff Management",
      "Appointment Oversight",
    ],
    color: "bg-blue-50 text-blue-600",
    link: "/admin",
  },
];

const stats = [
  { label: "Active Patients", value: "12,400+" },
  { label: "Specialist Doctors", value: "340+" },
  { label: "Appointments Completed", value: "98,200+" },
  { label: "Uptime", value: "99.9%" },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-border">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="w-6 h-6 text-primary" />
            <span className="text-xl font-bold text-primary">
              Aura Standard
            </span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
            <a
              href="#features"
              className="hover:text-foreground transition-colors"
            >
              Features
            </a>
            <a
              href="#portals"
              className="hover:text-foreground transition-colors"
            >
              Portals
            </a>
            <a
              href="#stats"
              className="hover:text-foreground transition-colors"
            >
              Impact
            </a>
          </nav>
          <Link to="/auth">
            <Button
              className="bg-primary text-primary-foreground hover:bg-primary/90"
              data-ocid="nav.primary_button"
            >
              Get Started <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative bg-gradient-to-br from-primary to-[oklch(0.38_0.09_194)] text-white overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-10 w-64 h-64 rounded-full bg-white/20 blur-3xl" />
          <div className="absolute bottom-10 right-10 w-96 h-96 rounded-full bg-white/10 blur-3xl" />
        </div>
        <div className="relative max-w-7xl mx-auto px-6 py-24 md:py-36 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <Badge className="mb-6 bg-white/20 text-white border-white/30 hover:bg-white/30">
              Complete Healthcare Ecosystem
            </Badge>
            <h1 className="text-4xl md:text-6xl font-bold leading-tight mb-6">
              Your Complete
              <br />
              <span className="text-[oklch(0.9_0.06_194)]">
                Healthcare Ecosystem
              </span>
            </h1>
            <p className="text-lg md:text-xl text-white/80 max-w-2xl mx-auto mb-10">
              Bridging patients, doctors, and administrators in one unified
              platform. Streamlined care, smarter operations, better outcomes.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/auth">
                <Button
                  size="lg"
                  className="bg-white text-primary hover:bg-white/90 font-semibold"
                  data-ocid="hero.primary_button"
                >
                  Start as Patient
                </Button>
              </Link>
              <Link to="/auth">
                <Button
                  size="lg"
                  variant="outline"
                  className="border-white/50 text-white bg-white/10 hover:bg-white/20"
                  data-ocid="hero.secondary_button"
                >
                  Healthcare Provider
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Stats */}
      <section id="stats" className="bg-white border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="text-center"
            >
              <div className="text-3xl font-bold text-primary">{s.value}</div>
              <div className="text-sm text-muted-foreground mt-1">
                {s.label}
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-7xl mx-auto px-6 py-20">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-bold text-foreground mb-3">
            Built for Every Role
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Three purpose-built portals with intelligent workflows and real-time
            data.
          </p>
        </div>
        <div id="portals" className="grid md:grid-cols-3 gap-8">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.15 }}
              className="bg-card rounded-2xl p-8 shadow-sm border border-border hover:shadow-md transition-shadow flex flex-col"
            >
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center mb-5 ${f.color}`}
              >
                <f.icon className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-semibold mb-3">{f.title}</h3>
              <p className="text-muted-foreground text-sm mb-5">
                {f.description}
              </p>
              <ul className="space-y-2 mb-6 flex-1">
                {f.items.map((item) => (
                  <li key={item} className="flex items-center gap-2 text-sm">
                    <ShieldCheck className="w-4 h-4 text-primary flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
              <Link to={f.link as "/auth" | "/admin"} data-ocid="portals.link">
                <Button
                  variant="outline"
                  className="w-full border-primary text-primary hover:bg-primary hover:text-white transition-colors"
                >
                  Enter Portal <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA Banner */}
      <section className="bg-primary mx-6 md:mx-auto max-w-7xl rounded-2xl mb-20 px-8 py-16 text-center text-white">
        <h2 className="text-3xl font-bold mb-4">
          Ready to Transform Healthcare?
        </h2>
        <p className="text-white/80 mb-8 max-w-xl mx-auto">
          Join thousands of patients and healthcare providers using Aura
          Standard.
        </p>
        <Link to="/auth">
          <Button
            size="lg"
            className="bg-white text-primary hover:bg-white/90 font-semibold"
            data-ocid="cta.primary_button"
          >
            Get Started Free <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </Link>
      </section>

      {/* Footer */}
      <footer className="bg-primary text-white">
        <div className="max-w-7xl mx-auto px-6 py-10">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5" />
              <span className="font-bold text-lg">Aura Standard</span>
            </div>
            <div className="flex items-center gap-6 text-white/70 text-sm">
              <a
                href="#features"
                className="hover:text-white transition-colors"
              >
                Features
              </a>
              <a href="#portals" className="hover:text-white transition-colors">
                Portals
              </a>
              <Link to="/auth" className="hover:text-white transition-colors">
                Sign In
              </Link>
            </div>
          </div>
          <div className="border-t border-white/20 mt-6 pt-6 text-center text-white/60 text-sm">
            © {new Date().getFullYear()}. Built with ❤️ using{" "}
            <a
              href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
              className="underline hover:text-white"
              target="_blank"
              rel="noreferrer"
            >
              caffeine.ai
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
