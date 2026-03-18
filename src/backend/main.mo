import Map "mo:core/Map";
import List "mo:core/List";
import Array "mo:core/Array";
import Text "mo:core/Text";
import Runtime "mo:core/Runtime";
import Iter "mo:core/Iter";
import Nat "mo:core/Nat";
import Order "mo:core/Order";
import Principal "mo:core/Principal";
import Time "mo:core/Time";
import Stripe "stripe/stripe";
import AccessControl "authorization/access-control";
import OutCall "http-outcalls/outcall";
import MixinAuthorization "authorization/MixinAuthorization";
import MixinStorage "blob-storage/Mixin";

actor {
  include MixinStorage();

  // *** TYPES ***
  public type UserRole = AccessControl.UserRole;

  public type SubscriptionTier = {
    #free;
    #premium;
  };

  public type DoctorSpecialty = {
    #general;
    #cardiology;
    #dermatology;
    #neurology;
  };

  public type AvailabilityStatus = {
    #available;
    #unavailable;
    #busy;
  };

  public type AppointmentStatus = {
    #pending;
    #confirmed;
    #completed;
    #cancelled;
  };

  public type PatientProfile = {
    name : Text;
    email : Text;
    subscriptionTier : SubscriptionTier;
    dateOfBirth : Text;
    gender : Text;
    insuranceProvider : ?Text;
    emergencyContact : ?Text;
    phoneNumber : Text;
    address : ?Text;
    medicalHistory : ?Text;
  };

  public type DoctorProfile = {
    name : Text;
    email : Text;
    specialty : DoctorSpecialty;
    availability : AvailabilityStatus;
    licenseNumber : Text;
    clinicAddress : ?Text;
    phoneNumber : Text;
    yearsOfExperience : ?Nat;
    bio : ?Text;
  };


  public type DoctorEntry = {
    id : Principal;
    profile : DoctorProfile;
  };

  public type Appointment = {
    id : Text;
    patientId : Principal;
    doctorId : Principal;
    dateTime : Text;
    status : AppointmentStatus;
    reason : Text;
    createdAt : Int;
    updatedAt : Int;
  };

  public type MedicalReport = {
    id : Text;
    patientId : Principal;
    doctorId : Principal;
    appointmentId : Text;
    title : Text;
    content : Text;
    diagnosis : Text;
    prescription : Text;
    dateCreated : Int;
    isPremium : Bool;
  };


  public type PatientReview = {
    id : Text;
    patientId : Principal;
    doctorId : Principal;
    rating : Nat;
    comment : Text;
    createdAt : Int;
  };

  public type InventoryItem = {
    id : Text;
    name : Text;
    quantity : Nat;
    unit : Text;
    category : Text;
    reorderLevel : Nat;
    createdAt : Int;
    updatedAt : Int;
  };

  public type FinancialSummary = {
    totalPremiumSubscribers : Nat;
    monthlyRevenueEstimate : Nat;
    totalAppointments : Nat;
    pendingAppointments : Nat;
    confirmedAppointments : Nat;
    completedAppointments : Nat;
    cancelledAppointments : Nat;
  };

  public type UserProfile = {
    name : Text;
    userType : { #patient; #doctor; #admin };
  };

  module Appointment {
    public func compare(appointment1 : Appointment, appointment2 : Appointment) : Order.Order {
      Text.compare(appointment1.id, appointment2.id);
    };
  };

  module InventoryItem {
    public func compare(item1 : InventoryItem, item2 : InventoryItem) : Order.Order {
      Text.compare(item1.id, item2.id);
    };
  };

  // *** STATE ***
  let accessControlState = AccessControl.initState();

  let patients = Map.empty<Principal, PatientProfile>();
  let doctors = Map.empty<Principal, DoctorProfile>();
  let appointments = Map.empty<Text, Appointment>();
  let medicalReports = Map.empty<Text, MedicalReport>();
  let inventory = Map.empty<Text, InventoryItem>();
  let reviews = Map.empty<Text, PatientReview>();
  let userProfiles = Map.empty<Principal, UserProfile>();
  var premiumSubscribers : Nat = 0;
  var sampleDoctorsSeeded : Bool = false;

  var stripeConfig : ?Stripe.StripeConfiguration = null;

  include MixinAuthorization(accessControlState);

  // *** UTILS ***
  func getCurrentTimestamp() : Int {
    Time.now();
  };

  func generateId(prefix : Text) : Text {
    let timestamp = getCurrentTimestamp();
    prefix # "-" # timestamp.toText();
  };

  func getPatient(caller : Principal) : PatientProfile {
    switch (patients.get(caller)) {
      case (null) {
        Runtime.trap("Patient does not exist");
      };
      case (?patient) { patient };
    };
  };

  func getDoctor(caller : Principal) : DoctorProfile {
    switch (doctors.get(caller)) {
      case (null) {
        Runtime.trap("Doctor does not exist");
      };
      case (?doctor) { doctor };
    };
  };

  func isPatient(principal : Principal) : Bool {
    patients.containsKey(principal);
  };

  func isDoctor(principal : Principal) : Bool {
    doctors.containsKey(principal);
  };

  // *** SAMPLE DATA ***
  // Seeds 3 sample doctors for demo purposes. Idempotent.
  public shared func seedSampleDoctors() : async () {
    if (sampleDoctorsSeeded) { return };

    let doc1Id = Principal.fromText("rrkah-fqaaa-aaaaa-aaaaq-cai");
    let doc2Id = Principal.fromText("ryjl3-tyaaa-aaaaa-aaaba-cai");
    let doc3Id = Principal.fromText("r7inp-6aaaa-aaaaa-aaabq-cai");

    doctors.add(doc1Id, {
      name = "Dr. Sarah Mitchell";
      email = "s.mitchell@aurastandard.health";
      specialty = #cardiology;
      availability = #available;
      licenseNumber = "CARD-2019-001";
      clinicAddress = ?"Cardiology Wing, Floor 3";
      phoneNumber = "+1-555-0101";
      yearsOfExperience = ?12;
      bio = ?"Specialist in preventive cardiology and heart disease management with over 12 years of experience.";
    });
    userProfiles.add(doc1Id, { name = "Dr. Sarah Mitchell"; userType = #doctor });

    doctors.add(doc2Id, {
      name = "Dr. James Okafor";
      email = "j.okafor@aurastandard.health";
      specialty = #general;
      availability = #available;
      licenseNumber = "GP-2015-042";
      clinicAddress = ?"General Practice, Floor 1";
      phoneNumber = "+1-555-0202";
      yearsOfExperience = ?9;
      bio = ?"Experienced general practitioner focused on family health, preventive care, and chronic disease management.";
    });
    userProfiles.add(doc2Id, { name = "Dr. James Okafor"; userType = #doctor });

    doctors.add(doc3Id, {
      name = "Dr. Priya Sharma";
      email = "p.sharma@aurastandard.health";
      specialty = #neurology;
      availability = #available;
      licenseNumber = "NEURO-2017-088";
      clinicAddress = ?"Neurology Dept, Floor 4";
      phoneNumber = "+1-555-0303";
      yearsOfExperience = ?8;
      bio = ?"Neurologist specializing in headache disorders, epilepsy, and neurodegenerative diseases.";
    });
    userProfiles.add(doc3Id, { name = "Dr. Priya Sharma"; userType = #doctor });

    sampleDoctorsSeeded := true;
  };

  // *** USER PROFILE MANAGEMENT ***
  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  // *** USER MANAGEMENT ***
  public shared ({ caller }) func registerPatient(profile : PatientProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can register as patients");
    };

    if (patients.containsKey(caller) or doctors.containsKey(caller)) {
      Runtime.trap("User is already registered");
    };

    let newProfile = {
      profile with
      subscriptionTier = #free;
    };

    patients.add(caller, newProfile);

    let userProfile : UserProfile = {
      name = profile.name;
      userType = #patient;
    };
    userProfiles.add(caller, userProfile);
  };

  public query ({ caller }) func getPatientProfile(patientId : Principal) : async PatientProfile {
    if (caller != patientId and not AccessControl.isAdmin(accessControlState, caller)) {
      if (not isDoctor(caller)) {
        Runtime.trap("Unauthorized: Can only view your own profile");
      };

      let hasAppointment = appointments.values().toArray().filter(
        func(a : Appointment) : Bool {
          a.doctorId == caller and a.patientId == patientId
        }
      ).size() > 0;

      if (not hasAppointment) {
        Runtime.trap("Unauthorized: Doctors can only view profiles of their patients");
      };
    };

    switch (patients.get(patientId)) {
      case (null) {
        Runtime.trap("Patient does not exist");
      };
      case (?profile) { profile };
    };
  };

  // *** DOCTOR MANAGEMENT ***
  public shared ({ caller }) func registerDoctor(profile : DoctorProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can register as doctors");
    };

    if (patients.containsKey(caller) or doctors.containsKey(caller)) {
      Runtime.trap("User is already registered");
    };

    doctors.add(caller, profile);

    let userProfile : UserProfile = {
      name = profile.name;
      userType = #doctor;
    };
    userProfiles.add(caller, userProfile);
  };

  public query ({ caller }) func getDoctorProfile(doctorId : Principal) : async DoctorProfile {
    switch (doctors.get(doctorId)) {
      case (null) {
        Runtime.trap("Doctor does not exist");
      };
      case (?profile) { profile };
    };
  };

  public shared ({ caller }) func updateDoctorAvailability(status : AvailabilityStatus) : async () {
    if (not isDoctor(caller)) {
      Runtime.trap("Unauthorized: Only doctors can update availability");
    };

    let doctor = getDoctor(caller);
    let updatedDoctor = {
      doctor with
      availability = status;
    };
    doctors.add(caller, updatedDoctor);
  };

  // *** APPOINTMENTS ***
  public shared ({ caller }) func bookAppointment(doctorId : Principal, dateTime : Text, reason : Text) : async Text {
    if (not isPatient(caller)) {
      Runtime.trap("Unauthorized: Only patients can book appointments");
    };

    let _ = getPatient(caller);

    if (not doctors.containsKey(doctorId)) {
      Runtime.trap("Doctor does not exist");
    };

    let appointmentId = generateId("appointment");
    let now = getCurrentTimestamp();

    let appointment : Appointment = {
      id = appointmentId;
      patientId = caller;
      doctorId;
      dateTime;
      status = #pending;
      reason;
      createdAt = now;
      updatedAt = now;
    };

    appointments.add(appointmentId, appointment);
    appointmentId;
  };

  public shared ({ caller }) func confirmAppointment(appointmentId : Text) : async () {
    if (not isDoctor(caller)) {
      Runtime.trap("Unauthorized: Only doctors can confirm appointments");
    };

    switch (appointments.get(appointmentId)) {
      case (null) {
        Runtime.trap("Appointment does not exist");
      };
      case (?appointment) {
        if (appointment.doctorId != caller) {
          Runtime.trap("Unauthorized: Can only confirm your own appointments");
        };
        updateAppointmentStatusInternal(appointmentId, #confirmed);
      };
    };
  };

  public shared ({ caller }) func completeAppointment(appointmentId : Text) : async () {
    if (not isDoctor(caller)) {
      Runtime.trap("Unauthorized: Only doctors can complete appointments");
    };

    switch (appointments.get(appointmentId)) {
      case (null) {
        Runtime.trap("Appointment does not exist");
      };
      case (?appointment) {
        if (appointment.doctorId != caller) {
          Runtime.trap("Unauthorized: Can only complete your own appointments");
        };
        updateAppointmentStatusInternal(appointmentId, #completed);
      };
    };
  };

  public shared ({ caller }) func cancelAppointment(appointmentId : Text) : async () {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      switch (appointments.get(appointmentId)) {
        case (null) {
          Runtime.trap("Appointment does not exist");
        };
        case (?appointment) {
          if (appointment.patientId != caller and appointment.doctorId != caller) {
            Runtime.trap("Unauthorized: Can only cancel your own appointments");
          };
        };
      };
    };

    updateAppointmentStatusInternal(appointmentId, #cancelled);
  };

  func updateAppointmentStatusInternal(appointmentId : Text, status : AppointmentStatus) {
    switch (appointments.get(appointmentId)) {
      case (null) {
        Runtime.trap("Appointment does not exist");
      };
      case (?appointment) {
        let updatedAppointment = {
          appointment with
          status;
          updatedAt = getCurrentTimestamp();
        };
        appointments.add(appointmentId, updatedAppointment);
      };
    };
  };

  public query ({ caller }) func getAppointment(appointmentId : Text) : async Appointment {
    switch (appointments.get(appointmentId)) {
      case (null) {
        Runtime.trap("Appointment does not exist");
      };
      case (?appointment) {
        if (not AccessControl.isAdmin(accessControlState, caller)) {
          if (appointment.patientId != caller and appointment.doctorId != caller) {
            Runtime.trap("Unauthorized: Can only view your own appointments");
          };
        };
        appointment;
      };
    };
  };

  public query ({ caller }) func getMyAppointments() : async [Appointment] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view appointments");
    };

    let patientOwned = appointments.values().toArray().filter(
      func(a) { a.patientId == caller }
    );

    let doctorOwned = appointments.values().toArray().filter(
      func(a) { a.doctorId == caller }
    );

    let combined : List.List<Appointment> = List.fromArray<Appointment>(patientOwned.concat(doctorOwned));
    combined.toArray();
  };

  public query ({ caller }) func getAllAppointments() : async [Appointment] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can view all appointments");
    };
    appointments.values().toArray();
  };

  // *** MEDICAL REPORTS ***
  public shared ({ caller }) func createMedicalReport(
    appointmentId : Text,
    title : Text,
    content : Text,
    diagnosis : Text,
    prescription : Text
  ) : async Text {
    if (not isDoctor(caller)) {
      Runtime.trap("Unauthorized: Only doctors can create medical reports");
    };

    let _ = getDoctor(caller);

    if (not appointments.containsKey(appointmentId)) {
      Runtime.trap("Appointment does not exist");
    };

    let appointment = switch (appointments.get(appointmentId)) {
      case (null) { Runtime.trap("Appointment does not exist") };
      case (?a) { a };
    };

    if (appointment.doctorId != caller) {
      Runtime.trap("Unauthorized: Can only create reports for your own appointments");
    };

    let isPremium = switch (patients.get(appointment.patientId)) {
      case (?patient) { patient.subscriptionTier == #premium };
      case (null) { false };
    };

    let reportId = generateId("report");
    let now = getCurrentTimestamp();

    let report : MedicalReport = {
      id = reportId;
      patientId = appointment.patientId;
      doctorId = caller;
      appointmentId;
      title;
      content;
      diagnosis;
      prescription;
      dateCreated = now;
      isPremium;
    };

    medicalReports.add(reportId, report);
    reportId;
  };

  public query ({ caller }) func getMedicalReport(reportId : Text) : async MedicalReport {
    switch (medicalReports.get(reportId)) {
      case (null) {
        Runtime.trap("Report does not exist");
      };
      case (?report) {
        if (not AccessControl.isAdmin(accessControlState, caller)) {
          if (report.patientId != caller and report.doctorId != caller) {
            Runtime.trap("Unauthorized: Can only view your own reports");
          };
        };

        if (report.patientId == caller and not report.isPremium) {
          let teaser : MedicalReport = {
            report with
            content = "Upgrade to Premium to view full report";
            diagnosis = "Upgrade to view";
            prescription = "Upgrade to view";
          };
          teaser;
        } else {
          report;
        };
      };
    };
  };

  public query ({ caller }) func getMyMedicalReports() : async [MedicalReport] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view medical reports");
    };

    let patientReports = medicalReports.values().toArray().filter(
      func(r : MedicalReport) : Bool {
        r.patientId == caller
      }
    );

    let doctorReports = medicalReports.values().toArray().filter(
      func(r : MedicalReport) : Bool {
        r.doctorId == caller
      }
    );

    let gatedPatientReports = patientReports.map(
      func(report : MedicalReport) : MedicalReport {
        if (not report.isPremium) {
          {
            report with
            content = "Upgrade to Premium to view full report";
            diagnosis = "Upgrade to view";
            prescription = "Upgrade to view";
          };
        } else {
          report;
        };
      }
    );

    let combined : List.List<MedicalReport> = List.fromArray<MedicalReport>(gatedPatientReports.concat(doctorReports));
    combined.toArray();
  };

  // *** SUBSCRIPTION & PAYMENTS ***
  public shared ({ caller }) func upgradeToPremiumSession(paymentSessionId : Text) : async () {
    if (not isPatient(caller)) {
      Runtime.trap("Unauthorized: Only patients can upgrade to premium");
    };

    switch (patients.get(caller)) {
      case (null) {
        Runtime.trap("Patient does not exist");
      };
      case (?currentPatient) {
        let sessionStatus = await Stripe.getSessionStatus(getStripeConfig(), paymentSessionId, transform);

        switch (sessionStatus) {
          case (#completed _) {
            let updatedPatient = {
              currentPatient with
              subscriptionTier = #premium;
            };
            patients.add(caller, updatedPatient);
            premiumSubscribers += 1;
          };
          case (#failed _) {
            Runtime.trap("Payment not completed");
          };
        };
      };
    };
  };

  public shared ({ caller }) func setStripeConfiguration(config : Stripe.StripeConfiguration) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can perform this action");
    };
    stripeConfig := ?config;
  };

  public query func isStripeConfigured() : async Bool {
    stripeConfig != null;
  };

  func getStripeConfig() : Stripe.StripeConfiguration {
    switch (stripeConfig) {
      case (null) { Runtime.trap("Stripe needs to be configured") };
      case (?value) { value };
    };
  };

  public func getStripeSessionStatus(sessionId : Text) : async Stripe.StripeSessionStatus {
    await Stripe.getSessionStatus(getStripeConfig(), sessionId, transform);
  };

  public shared ({ caller }) func createCheckoutSession(items : [Stripe.ShoppingItem], successUrl : Text, cancelUrl : Text) : async Text {
    await Stripe.createCheckoutSession(getStripeConfig(), caller, items, successUrl, cancelUrl, transform);
  };

  // *** INVENTORY MANAGEMENT ***
  public shared ({ caller }) func createInventoryItem(item : InventoryItem) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can perform this action");
    };

    let now = getCurrentTimestamp();
    let newItem = {
      item with
      createdAt = now;
      updatedAt = now;
    };

    inventory.add(item.id, newItem);
  };

  public shared ({ caller }) func updateInventoryItem(item : InventoryItem) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can perform this action");
    };

    switch (inventory.get(item.id)) {
      case (null) {
        Runtime.trap("Inventory item does not exist");
      };
      case (?existingItem) {
        let updatedItem = {
          item with
          createdAt = existingItem.createdAt;
          updatedAt = getCurrentTimestamp();
        };
        inventory.add(item.id, updatedItem);
      };
    };
  };

  public shared ({ caller }) func deleteInventoryItem(itemId : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can perform this action");
    };
    inventory.remove(itemId);
  };

  public query ({ caller }) func getInventoryItem(itemId : Text) : async InventoryItem {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can view inventory");
    };

    switch (inventory.get(itemId)) {
      case (null) {
        Runtime.trap("Inventory item does not exist");
      };
      case (?item) { item };
    };
  };

  public query ({ caller }) func getAllInventory() : async [InventoryItem] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can view inventory");
    };
    inventory.values().toArray().sort();
  };

  // *** ADMIN FUNCTIONS ***
  public query ({ caller }) func getFinancialSummary() : async FinancialSummary {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can view financial summary");
    };

    let allAppointments = appointments.values().toArray();
    let pending = allAppointments.filter(func(a : Appointment) : Bool { a.status == #pending }).size();
    let confirmed = allAppointments.filter(func(a : Appointment) : Bool { a.status == #confirmed }).size();
    let completed = allAppointments.filter(func(a : Appointment) : Bool { a.status == #completed }).size();
    let cancelled = allAppointments.filter(func(a : Appointment) : Bool { a.status == #cancelled }).size();

    {
      totalPremiumSubscribers = premiumSubscribers;
      monthlyRevenueEstimate = premiumSubscribers * 29;
      totalAppointments = allAppointments.size();
      pendingAppointments = pending;
      confirmedAppointments = confirmed;
      completedAppointments = completed;
      cancelledAppointments = cancelled;
    };
  };

  public query ({ caller }) func getAllPatients() : async [PatientProfile] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can view all patients");
    };
    patients.values().toArray();
  };

  public query ({ caller }) func getAllDoctors() : async [DoctorProfile] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can view all doctors");
    };
    doctors.values().toArray();
  };


  public query func getDoctorDirectory() : async [DoctorEntry] {
    doctors.entries().toArray().map(
      func((id, profile) : (Principal, DoctorProfile)) : DoctorEntry {
        { id; profile };
      }
    );
  };

  // *** REVIEWS ***
  public shared ({ caller }) func submitReview(doctorId : Principal, rating : Nat, comment : Text) : async () {
    if (not isPatient(caller)) {
      Runtime.trap("Unauthorized: Only patients can submit reviews");
    };
    if (rating < 1 or rating > 5) {
      Runtime.trap("Rating must be between 1 and 5");
    };
    if (not doctors.containsKey(doctorId)) {
      Runtime.trap("Doctor does not exist");
    };
    let reviewId = generateId("review");
    let review : PatientReview = {
      id = reviewId;
      patientId = caller;
      doctorId;
      rating;
      comment;
      createdAt = getCurrentTimestamp();
    };
    reviews.add(reviewId, review);
  };

  public query func getDoctorReviews(doctorId : Principal) : async [PatientReview] {
    reviews.values().toArray().filter(
      func(r : PatientReview) : Bool { r.doctorId == doctorId }
    );
  };

  public query ({ caller }) func getMyPatients() : async [PatientProfile] {
    if (not isDoctor(caller)) {
      Runtime.trap("Unauthorized: Only doctors can view their patients");
    };
    let myAppointments = appointments.values().toArray().filter(
      func(a : Appointment) : Bool { a.doctorId == caller }
    );
    let patientIds = myAppointments.map(func(a : Appointment) : Principal { a.patientId });
    let unique = Map.empty<Principal, Bool>();
    for (pid in patientIds.vals()) {
      unique.add(pid, true);
    };
    unique.keys().toArray().filterMap(
      func(pid : Principal) : ?PatientProfile { patients.get(pid) }
    );
  };

  // *** HELPERS ***
  public query ({ caller }) func transform(input : OutCall.TransformationInput) : async OutCall.TransformationOutput {
    OutCall.transform(input);
  };
};
