import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import BASE_URL from "../../../Base";

import {
  FaUserCircle,
  FaCalendarAlt,
  FaEdit,
  FaTrash,
  FaTimes,
  FaInfoCircle,
  FaPlus,
  FaClock,
  FaCheck,
  FaRupeeSign,
  FaVideo,
  FaChevronLeft,
  FaChevronRight,
  FaCoffee,
} from "react-icons/fa";

import "./Calender.css";

// =====================================
// HELPERS
// =====================================

const WEEKDAYS = [
  { label: "Sun", value: 0 },
  { label: "Mon", value: 1 },
  { label: "Tue", value: 2 },
  { label: "Wed", value: 3 },
  { label: "Thu", value: 4 },
  { label: "Fri", value: 5 },
  { label: "Sat", value: 6 },
];

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const LEGEND = [
  "available",
  "booked",
  "completed",
  "confirmed",
  "missed",
  "rescheduled",
  "expired",
];

const getApiErrorMessage = (result, fallback = "Something went wrong") => {
  if (!result) return fallback;

  if (Array.isArray(result.errors) && result.errors.length > 0) {
    const messages = result.errors.flatMap((error) => {
      if (typeof error === "string") return [error];

      if (typeof error === "object" && error !== null) {
        return Object.values(error).flatMap((value) =>
          Array.isArray(value)
            ? value.map((item) =>
                typeof item === "string" ? item : JSON.stringify(item)
              )
            : [String(value)]
        );
      }

      return [];
    });

    if (messages.length) return messages.join(", ");
  }

  return result.message || fallback;
};

const parseApiResponse = async (response) => {
  const text = await response.text();

  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { message: text || "Invalid server response" };
  }
};

// API kabhi  data: [ ... ]  deta hai, kabhi  data: { availability: [ ... ] }
const extractAvailabilityList = (result) => {
  const data = result?.data;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.availability)) return data.availability;
  return [];
};

const getLocalDate = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const createSlot = () => ({
  id: `${Date.now()}-${Math.random()}`,
  startTime: "",
});

const addMinutes = (startTime, duration = 30) => {
  if (!startTime) return "";
  const [h, m] = startTime.split(":").map(Number);
  const total = h * 60 + m + duration;

  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(
    total % 60
  ).padStart(2, "0")}`;
};

const toMinutes = (time) => {
  const [h, m] = String(time).slice(0, 5).split(":").map(Number);
  return h * 60 + m;
};

const hhmm = (time) => (time ? String(time).slice(0, 5) : "");

const getDateRange = (startDate, endDate, weekdays) => {
  const dates = [];
  const current = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);

  while (current <= end) {
    if (weekdays.includes(current.getDay())) {
      dates.push(getLocalDate(current));
    }
    current.setDate(current.getDate() + 1);
  }

  return dates;
};

const prettyDate = (date) =>
  date
    ? new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "";

const prettyLongDate = (date) =>
  date
    ? new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "";

const prettyDateTime = (iso) =>
  iso
    ? new Date(iso).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

const prettyTime = (time) => {
  if (!time) return "--:--";
  const [h, m] = time.split(":").map(Number);

  return `${String(h % 12 || 12).padStart(2, "0")}:${String(m).padStart(
    2,
    "0"
  )} ${h >= 12 ? "PM" : "AM"}`;
};

const sortSlots = (slots = []) =>
  [...slots].sort((a, b) =>
    hhmm(a.start_time).localeCompare(hhmm(b.start_time))
  );

// slot booked hai ya nahi (patient attached)
const isBookedSlot = (slot) => !!(slot?.is_booked && slot?.booked_by);

// slot ki real state:
// booked  -> booked_by.appointment_status (completed / confirmed / missed ...)
// warna   -> expired (status expired ya past date) / available
const getSlotState = (slot, isPastDate) => {
  if (isBookedSlot(slot)) {
    return slot.booked_by.appointment_status || "booked";
  }
  if (slot.status === "expired" || isPastDate) return "expired";
  return slot.status || "available";
};

// drawer me: sirf "available" slot edit / delete ho sakta hai
const isLockedSlot = (slot) => !!slot.status && slot.status !== "available";

// =====================================
// MAIN COMPONENT
// =====================================

const BookedSlotsCalendar = ({ setActiveTab }) => {
  const { DoctorId } = useParams();
  const navigate = useNavigate();

  const now = new Date();

  const [availabilityData, setAvailabilityData] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [expandedDates, setExpandedDates] = useState({});

  // POLICY
  const [globalFee, setGlobalFee] = useState(0);
  const [slotDuration, setSlotDuration] = useState(30);
  const [loadingPolicy, setLoadingPolicy] = useState(true);
  const [policyError, setPolicyError] = useState(false);

  // DRAWER
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerDate, setDrawerDate] = useState("");
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [drawerSlots, setDrawerSlots] = useState([]);

  // NEW SLOTS (inside drawer)
  const [addSlots, setAddSlots] = useState([]);
  const [addManualFee, setAddManualFee] = useState("");
  const [repeatEnabled, setRepeatEnabled] = useState(false);
  const [repeatDays, setRepeatDays] = useState([]);
  const [repeatUntil, setRepeatUntil] = useState("");
  const [addSaving, setAddSaving] = useState(false);

  // INLINE EDIT OF EXISTING SLOT
  const [editingId, setEditingId] = useState(null);
  const [editStart, setEditStart] = useState("");
  const [editManualFee, setEditManualFee] = useState("");
  const [editSaving, setEditSaving] = useState(false);

  // DELETE
  const [deletingSlot, setDeletingSlot] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // SLOT / APPOINTMENT DETAILS MODAL (har slot pe click)
  const [detailSlot, setDetailSlot] = useState(null);

  // API URLS
  const API_URL = `${BASE_URL}/doctors/admin/availability/?doctor_id=${DoctorId}`;
  const SLOT_API_URL = `${BASE_URL}/doctors/admin/availability/`;

  const isGlobalFeeAvailable = globalFee > 0;
  const todayStr = getLocalDate();

  const authFail = () => {
    sessionStorage.removeItem("superadmin_token");
    toast.error("Session expired. Please login again");
    navigate("/login");
  };

  const getToken = () => {
    const token = sessionStorage.getItem("superadmin_token");

    if (!token) {
      toast.error("Session expired. Please login again");
      navigate("/login");
      return null;
    }

    return token;
  };

  // CALENDAR GRID
  const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
  const firstDay = new Date(selectedYear, selectedMonth, 1).getDay();
  const calendarDays = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const formatDate = (day) =>
    `${selectedYear}-${String(selectedMonth + 1).padStart(2, "0")}-${String(
      day
    ).padStart(2, "0")}`;

  const goPrevMonth = () => {
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear((y) => y - 1);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear((y) => y + 1);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };

  // =====================================
  // GET DOCTOR SERVICES POLICY
  // =====================================

  const fetchDoctorServicesPolicy = useCallback(async () => {
    const token = sessionStorage.getItem("superadmin_token");

    if (!token) {
      toast.error("Session expired. Please login again");
      navigate("/login");
      return;
    }

    try {
      setLoadingPolicy(true);
      setPolicyError(false);

      const response = await fetch(
        `${BASE_URL}/policies/legal/configurations/?policy_type=doctor_services`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true",
          },
        }
      );

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("superadmin_token");
        toast.error("Session expired. Please login again");
        navigate("/login");
        return;
      }

      const result = await parseApiResponse(response);

      if (!response.ok || !result.success) {
        throw new Error(
          getApiErrorMessage(result, "Unable to fetch Doctor Services Policy")
        );
      }

      const policy = result?.data;

      if (!policy || policy.policy_type !== "doctor_services") {
        throw new Error("Doctor Services Policy not found");
      }

      if (!policy.is_active) {
        throw new Error("Doctor Services Policy is inactive");
      }

      const fee = Number(
        policy?.configuration?.consultation?.fee?.global_fee ?? 0
      );

      if (!Number.isFinite(fee) || fee < 0) {
        throw new Error("Invalid global consultation fee");
      }

      setGlobalFee(fee);
      setSlotDuration(
        Number(policy?.configuration?.consultation?.duration_minutes) || 30
      );
    } catch (error) {
      console.error("Doctor Services Policy Error:", error);
      setPolicyError(true);
      toast.error(error.message || "Failed to fetch policy");
    } finally {
      setLoadingPolicy(false);
    }
  }, [navigate]);

  // =====================================
  // GET ALL AVAILABILITY (calendar)
  // silent = true -> no full-page loader
  // =====================================

  const fetchAvailability = useCallback(
    async (silent = false) => {
      const token = sessionStorage.getItem("superadmin_token");

      if (!token) {
        toast.error("Session expired. Please login again");
        navigate("/login");
        return;
      }

      if (!silent) setLoading(true);

      try {
        const response = await fetch(API_URL, {
          method: "GET",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true",
          },
        });

        if (response.status === 401 || response.status === 403) {
          sessionStorage.removeItem("superadmin_token");
          toast.error("Session expired. Please login again");
          navigate("/login");
          return;
        }

        const result = await parseApiResponse(response);

        if (!response.ok || !result.success) {
          throw new Error(
            getApiErrorMessage(result, "Failed to fetch availability")
          );
        }

        setAvailabilityData(extractAvailabilityList(result));
      } catch (error) {
        console.error("Availability Fetch Error:", error);
        toast.error(error.message || "Failed to fetch availability");
      } finally {
        setLoading(false);
      }
    },
    [API_URL, navigate]
  );

  useEffect(() => {
    if (DoctorId) {
      fetchAvailability();
      fetchDoctorServicesPolicy();
    }
  }, [DoctorId, fetchAvailability, fetchDoctorServicesPolicy]);

  // =====================================
  // GET SLOTS BY DATE (drawer)
  // assumes  GET availability/?doctor_id=X&date=YYYY-MM-DD
  // =====================================

  const fetchSlotsByDate = useCallback(
    async (date) => {
      const token = sessionStorage.getItem("superadmin_token");
      if (!token) return;

      const localSlots =
        availabilityData.find((item) => item.date === date)?.slots || [];

      try {
        setDrawerLoading(true);

        const response = await fetch(`${API_URL}&date=${date}`, {
          method: "GET",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true",
          },
        });

        if (response.status === 401 || response.status === 403) {
          authFail();
          return;
        }

        const result = await parseApiResponse(response);

        if (!response.ok || result.success === false) {
          throw new Error(getApiErrorMessage(result, "Failed to fetch slots"));
        }

        const slots =
          extractAvailabilityList(result).find((item) => item.date === date)
            ?.slots ??
          result?.data?.slots ??
          [];

        setDrawerSlots(sortSlots(slots));
      } catch (error) {
        console.error("Slots By Date Error:", error);
        toast.error(error.message || "Failed to fetch slots");
        setDrawerSlots(sortSlots(localSlots));
      } finally {
        setDrawerLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [API_URL, availabilityData]
  );

  // =====================================
  // OPEN / CLOSE DRAWER
  // =====================================

  const handleCellClick = (date) => {
    if (date < todayStr) return;

    if (loadingPolicy) {
      toast.info("Please wait, loading consultation fee policy");
      return;
    }

    if (policyError) {
      toast.error("Unable to load consultation fee policy");
      return;
    }

    const localSlots =
      availabilityData.find((item) => item.date === date)?.slots || [];

    setDrawerDate(date);
    setDrawerSlots(sortSlots(localSlots));
    setAddSlots(localSlots.length ? [] : [createSlot()]);
    setAddManualFee("");
    setRepeatEnabled(false);
    setRepeatDays([]);
    setRepeatUntil("");
    setEditingId(null);
    setDrawerOpen(true);

    if (localSlots.length) fetchSlotsByDate(date);
  };

  const closeDrawer = () => {
    if (addSaving || editSaving) return;
    setDrawerOpen(false);
    setEditingId(null);
  };

  // HAR slot pe click -> details modal (past / expired / available / booked sab)
  const handleSlotClick = (e, date, slot) => {
    e.stopPropagation();
    setDetailSlot({ ...slot, date });
  };

  const hasExisting = drawerSlots.length > 0;

  // =====================================
  // NEW SLOTS (inside drawer)
  // =====================================

  const finalAddAmount = isGlobalFeeAvailable
    ? globalFee
    : Number(addManualFee);

  const updateAddSlot = (id, value) =>
    setAddSlots((prev) =>
      prev.map((s) => (s.id === id ? { ...s, startTime: value } : s))
    );

  const addAnotherSlot = () => setAddSlots((prev) => [...prev, createSlot()]);

  const removeAddSlot = (id) =>
    setAddSlots((prev) => prev.filter((s) => s.id !== id));

  const handleRepeatToggle = (checked) => {
    setRepeatEnabled(checked);

    if (checked) {
      const day = new Date(`${drawerDate}T00:00:00`).getDay();
      setRepeatDays((prev) => (prev.length ? prev : [day]));
    } else {
      setRepeatDays([]);
      setRepeatUntil("");
    }
  };

  const toggleRepeatDay = (day) =>
    setRepeatDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );

  const generatedSchedule = useMemo(() => {
    if (!drawerDate) return [];

    const validSlots = addSlots.filter((s) => s.startTime);
    if (!validSlots.length) return [];

    let dates = [drawerDate];

    if (repeatEnabled && repeatDays.length && repeatUntil) {
      dates = getDateRange(drawerDate, repeatUntil, repeatDays);
    }

    return dates.map((date) => ({
      date,
      slots: validSlots
        .map((s) => ({
          start_time: s.startTime,
          end_time: addMinutes(s.startTime, slotDuration),
          consultation_type: "video",
          amount: finalAddAmount,
        }))
        .sort((a, b) => a.start_time.localeCompare(b.start_time)),
    }));
  }, [
    addSlots,
    drawerDate,
    repeatEnabled,
    repeatDays,
    repeatUntil,
    slotDuration,
    finalAddAmount,
  ]);

  const totalSlotsToSave = generatedSchedule.reduce(
    (sum, d) => sum + d.slots.length,
    0
  );

  const validateAddSlots = () => {
    if (loadingPolicy || policyError) {
      toast.error("Consultation fee policy is not available");
      return false;
    }

    if (!drawerDate || drawerDate < todayStr) {
      toast.error("Please select today or a future date");
      return false;
    }

    if (!addSlots.length) {
      toast.error("Please add at least one slot");
      return false;
    }

    if (!Number.isFinite(finalAddAmount) || finalAddAmount <= 0) {
      toast.error("Please enter a valid consultation fee");
      return false;
    }

    for (const slot of addSlots) {
      if (!slot.startTime) {
        toast.error("Please select start time for all slots");
        return false;
      }

      if (toMinutes(slot.startTime) + slotDuration > 24 * 60) {
        toast.error(
          `Start time must allow a ${slotDuration}-minute slot to finish on the same day`
        );
        return false;
      }
    }

    if (repeatEnabled) {
      if (!repeatDays.length) {
        toast.error("Please select at least one repeat day");
        return false;
      }

      if (!repeatUntil) {
        toast.error("Please select the End Date");
        return false;
      }

      if (repeatUntil < drawerDate) {
        toast.error("End Date cannot be before the selected date");
        return false;
      }
    }

    if (!generatedSchedule.length) {
      toast.error("No valid dates found for the selected repeat days");
      return false;
    }

    const nowDate = new Date();

    for (const day of generatedSchedule) {
      if (day.date < todayStr) {
        toast.error(`Cannot create slots for past date ${prettyDate(day.date)}`);
        return false;
      }

      if (day.date === todayStr) {
        for (const slot of day.slots) {
          const [h, m] = slot.start_time.split(":").map(Number);
          const dt = new Date();
          dt.setHours(h, m, 0, 0);

          if (dt <= nowDate) {
            toast.error(
              `${prettyTime(slot.start_time)} is a past time. Please select a future time slot.`
            );
            return false;
          }
        }
      }

      for (let i = 1; i < day.slots.length; i++) {
        if (
          toMinutes(day.slots[i].start_time) <
          toMinutes(day.slots[i - 1].end_time)
        ) {
          toast.error(`Overlapping slots found on ${prettyDate(day.date)}`);
          return false;
        }
      }

      const existing =
        day.date === drawerDate
          ? drawerSlots
          : availabilityData.find((item) => item.date === day.date)?.slots ||
            [];

      for (const ns of day.slots) {
        const clash = existing.some(
          (ex) =>
            toMinutes(ns.start_time) < toMinutes(ex.end_time) &&
            toMinutes(ns.end_time) > toMinutes(ex.start_time)
        );

        if (clash) {
          toast.error(
            `${prettyTime(ns.start_time)} clashes with an existing slot on ${prettyDate(day.date)}`
          );
          return false;
        }
      }
    }

    return true;
  };

  // POST - SAVE NEW SLOTS
  const handleAddSlots = async () => {
    if (addSaving) return;
    if (!validateAddSlots()) return;

    const token = getToken();
    if (!token) return;

    const payload = {
      availability: generatedSchedule.map((item) => ({
        date: item.date,
        slots: item.slots.map((slot) => ({
          start_time: slot.start_time,
          end_time: slot.end_time,
          consultation_type: slot.consultation_type,
          amount: slot.amount,
        })),
      })),
    };

    try {
      setAddSaving(true);

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          "ngrok-skip-browser-warning": "true",
        },
        body: JSON.stringify(payload),
      });

      if (response.status === 401 || response.status === 403) {
        authFail();
        return;
      }

      const result = await parseApiResponse(response);

      if (!response.ok || result.success === false) {
        throw new Error(
          getApiErrorMessage(result, "Unable to add availability slots")
        );
      }

      toast.success(result.message || "Availability slots added successfully");

      setDrawerOpen(false);
      await fetchAvailability(true);
    } catch (error) {
      console.error("Add Slot Error:", error);
      toast.error(error.message || "Failed to add slots");
    } finally {
      setAddSaving(false);
    }
  };

  // =====================================
  // INLINE EDIT (existing slot) - PUT
  // =====================================

  const startEdit = (slot) => {
    setEditingId(slot.id);
    setEditStart(hhmm(slot.start_time));
    setEditManualFee(String(slot.amount ?? slot.consultation_fee ?? ""));
  };

  const cancelEdit = () => {
    if (editSaving) return;
    setEditingId(null);
  };

  const saveEdit = async (slot) => {
    if (!slot?.id) {
      toast.error("Slot ID is missing");
      return;
    }

    if (!editStart) {
      toast.error("Please select start time");
      return;
    }

    if (!isGlobalFeeAvailable) {
      if (
        editManualFee === "" ||
        !Number.isFinite(Number(editManualFee)) ||
        Number(editManualFee) <= 0
      ) {
        toast.error("Please enter a valid consultation fee");
        return;
      }
    }

    if (toMinutes(editStart) + slotDuration > 24 * 60) {
      toast.error("Please select a start time that finishes on the same day");
      return;
    }

    if (drawerDate === todayStr) {
      const [h, m] = editStart.split(":").map(Number);
      const dt = new Date();
      dt.setHours(h, m, 0, 0);

      if (dt <= new Date()) {
        toast.error("Please select a future time. Past time cannot be used.");
        return;
      }
    }

    const endTime = addMinutes(editStart, slotDuration);

    const clash = drawerSlots.some(
      (ex) =>
        ex.id !== slot.id &&
        toMinutes(editStart) < toMinutes(ex.end_time) &&
        toMinutes(endTime) > toMinutes(ex.start_time)
    );

    if (clash) {
      toast.error("This time clashes with another slot");
      return;
    }

    const token = getToken();
    if (!token) return;

    const payload = {
      start_time: `${editStart}:00`,
      end_time: `${endTime}:00`,
      amount: isGlobalFeeAvailable ? globalFee : Number(editManualFee),
    };

    try {
      setEditSaving(true);

      const response = await fetch(
        `${SLOT_API_URL}?id=${encodeURIComponent(slot.id)}`,
        {
          method: "PUT",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true",
          },
          body: JSON.stringify(payload),
        }
      );

      if (response.status === 401 || response.status === 403) {
        authFail();
        return;
      }

      const result = await parseApiResponse(response);

      if (!response.ok || result.success === false) {
        throw new Error(
          getApiErrorMessage(result, "Unable to update availability slot")
        );
      }

      toast.success(result.message || "Availability slot updated successfully");

      setEditingId(null);
      await Promise.all([
        fetchSlotsByDate(drawerDate),
        fetchAvailability(true),
      ]);
    } catch (error) {
      console.error("Update Slot Error:", error);
      toast.error(error.message || "Failed to update slot");
    } finally {
      setEditSaving(false);
    }
  };

  // =====================================
  // DELETE SLOT
  // =====================================

  const handleDeleteClick = (slot) => {
    if (!slot?.id) {
      toast.error("Slot ID is missing");
      return;
    }
    setDeletingSlot(slot);
  };

  const closeDeleteModal = () => {
    if (deleting) return;
    setDeletingSlot(null);
  };

  const handleDeleteSlot = async () => {
    if (!deletingSlot?.id) {
      toast.error("Slot ID is missing");
      return;
    }

    const token = getToken();
    if (!token) return;

    try {
      setDeleting(true);

      const response = await fetch(
        `${SLOT_API_URL}?id=${encodeURIComponent(deletingSlot.id)}`,
        {
          method: "DELETE",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true",
          },
        }
      );

      if (response.status === 401 || response.status === 403) {
        authFail();
        return;
      }

      const result = await parseApiResponse(response);

      if (!response.ok || result.success === false) {
        throw new Error(
          getApiErrorMessage(result, "Unable to delete availability slot")
        );
      }

      toast.success(result.message || "Availability slot deleted successfully");

      const deletedId = deletingSlot.id;
      setDeletingSlot(null);
      setDrawerSlots((prev) => prev.filter((s) => s.id !== deletedId));

      await fetchAvailability(true);
    } catch (error) {
      console.error("Delete Slot Error:", error);
      toast.error(error.message || "Failed to delete slot");
    } finally {
      setDeleting(false);
    }
  };

  // =====================================
  // UI
  // =====================================

  const drawerTitle = hasExisting ? "Edit Time Slots" : "Add Time Slots";

  return (
    <div className="slot-calendar-page">
      {/* HEADER BAND */}
      <div className="cal-header">
        <div className="cal-header-left">
          <div className="cal-header-icon">
            <FaCalendarAlt />
          </div>

          <div>
            <h2>
              {MONTHS[selectedMonth]} {selectedYear}
            </h2>
            <p>Manage your availability</p>
          </div>
        </div>

        {/* <div className="cal-header-right">
          {typeof setActiveTab === "function" && (
            <button
              type="button"
              className="cal-booked-btn"
              onClick={() => setActiveTab("Slot")}
            >
              View All Booked Slots
            </button>
          )}

          <button
            type="button"
            className="cal-nav-btn"
            onClick={goPrevMonth}
            aria-label="Previous month"
          >
            <FaChevronLeft />
          </button>

          <div className="cal-month-label">
            {MONTHS[selectedMonth]} {selectedYear}
          </div>

          <button
            type="button"
            className="cal-nav-btn"
            onClick={goNextMonth}
            aria-label="Next month"
          >
            <FaChevronRight />
          </button>
        </div> */}
      </div>

      {loading ? (
        <div className="calendar-loader">
          <div className="spinner" />
          <p>Loading availability...</p>
        </div>
      ) : (
        <div className="cal-body">
          <div className="cal-weekdays">
            {WEEKDAYS.map((d) => (
              <div key={d.value}>{d.label}</div>
            ))}
          </div>

          <div className="cal-grid">
            {Array.from({ length: firstDay }).map((_, index) => (
              <div key={`empty-${index}`} className="cal-cell cal-cell-empty" />
            ))}

            {calendarDays.map((day) => {
              const date = formatDate(day);
              const isPast = date < todayStr;
              const isToday = date === todayStr;

              const slots = sortSlots(
                availabilityData.find((item) => item.date === date)?.slots ||
                  []
              );

              const expanded = !!expandedDates[date];
              const visible = expanded ? slots : slots.slice(0, 2);

              return (
                <div
                  key={date}
                  className={`cal-cell ${isPast ? "past" : ""} ${
                    isToday ? "today" : ""
                  } ${drawerOpen && drawerDate === date ? "active" : ""}`}
                  onClick={() => handleCellClick(date)}
                >
                  <div className="cal-cell-top">
                    <div className={`cal-day ${isToday ? "today" : ""}`}>
                      {day}
                    </div>

                    {!isPast && (
                      <button
                        type="button"
                        className="cal-add-btn"
                        title="Add slot"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCellClick(date);
                        }}
                      >
                        <FaPlus />
                      </button>
                    )}
                  </div>

                  {slots.length === 0 ? (
                    !isPast && (
                      <div className="cal-empty-text">Click to add slot</div>
                    )
                  ) : (
                    <>
                      {visible.map((slot, index) => {
                        const state = getSlotState(slot, isPast);
                        const booked = isBookedSlot(slot);

                        return (
                          <div
                            key={slot.id || `${date}-${index}`}
                            className={`cal-chip ${state} clickable`}
                            onClick={(e) => handleSlotClick(e, date, slot)}
                            title="Click to view details"
                          >
                            <div className="cal-chip-time">
                              <FaVideo />
                              {hhmm(slot.start_time)} - {hhmm(slot.end_time)}
                            </div>

                            <div className="cal-chip-state">
                              {state === "completed" ? <FaCheck /> : <FaClock />}
                              <span>{state}</span>
                            </div>

                            {booked && (
                              <div className="cal-chip-patient">
                                <FaUserCircle />
                                <span>{slot.booked_by.patient_name}</span>
                              </div>
                            )}
                          </div>
                        );
                      })}

                      {slots.length > 2 && (
                        <button
                          type="button"
                          className="cal-more"
                          onClick={(e) => {
                            e.stopPropagation();
                            setExpandedDates((prev) => ({
                              ...prev,
                              [date]: !prev[date],
                            }));
                          }}
                        >
                          {expanded
                            ? "Show Less"
                            : `+${slots.length - 2} more slots`}
                        </button>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>

          <div className="cal-legend">
            {LEGEND.map((status) => (
              <div className="legend-item" key={status}>
                <span className={`legend-dot ${status}`} />
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =====================================
          RIGHT DRAWER  (Add / Edit time slots)
      ===================================== */}

      {drawerOpen && (
        <div
          className="add-drawer-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeDrawer();
          }}
        >
          <div className="add-drawer">
            <div className="add-drawer-header">
              <div>
                <h2>{drawerTitle}</h2>
                <p>
                  {new Date(`${drawerDate}T00:00:00`).toLocaleDateString(
                    "en-US",
                    {
                      weekday: "long",
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    }
                  )}
                </p>
              </div>

              <button
                type="button"
                className="add-drawer-close"
                onClick={closeDrawer}
                disabled={addSaving || editSaving}
              >
                <FaTimes />
              </button>
            </div>

            <div className="add-drawer-body">
              {drawerLoading && drawerSlots.length === 0 ? (
                <div className="drawer-loader">
                  <div className="spinner" />
                  <p>Loading slots...</p>
                </div>
              ) : (
                <>
                  {/* ---------- EXISTING SLOTS ---------- */}
                  {drawerSlots.map((slot, index) => {
                    const locked = isLockedSlot(slot);
                    const isEditing = editingId === slot.id;
                    const active = slot.is_active !== false;
                    const fee = slot.amount ?? slot.consultation_fee;
                    const lockedState = getSlotState(slot, false);

                    return (
                      <div
                        className={`ex-slot-card ${
                          !active && !locked ? "inactive" : ""
                        }`}
                        key={slot.id || index}
                      >
                        <div className="ex-slot-head">
                          <div className="ex-slot-head-left">
                            <span className="ex-slot-name">
                              Slot {index + 1}
                            </span>

                            {locked && (
                              <span className={`status ${lockedState}`}>
                                {lockedState}
                              </span>
                            )}
                          </div>

                          {!locked && !isEditing && (
                            <div className="ex-slot-actions">
                              <button
                                type="button"
                                className="ex-edit"
                                title="Edit slot"
                                onClick={() => startEdit(slot)}
                              >
                                <FaEdit />
                              </button>

                              <button
                                type="button"
                                className="ex-delete"
                                title="Delete slot"
                                onClick={() => handleDeleteClick(slot)}
                              >
                                <FaTrash />
                              </button>
                            </div>
                          )}
                        </div>

                        {isEditing ? (
                          <div className="ex-edit-form">
                            <div className="add-drawer-time-grid">
                              <div className="add-drawer-field">
                                <label>Start Time</label>
                                <div className="add-drawer-input-icon">
                                  <FaClock />
                                  <input
                                    type="time"
                                    value={editStart}
                                    onChange={(e) =>
                                      setEditStart(e.target.value)
                                    }
                                  />
                                </div>
                              </div>

                              <div className="add-drawer-field">
                                <label>End Time</label>
                                <div className="add-drawer-input-icon">
                                  <FaClock />
                                  <input
                                    type="time"
                                    value={addMinutes(editStart, slotDuration)}
                                    disabled
                                    readOnly
                                  />
                                </div>
                              </div>
                            </div>

                            <div className="add-drawer-field">
                              <label>Fees (₹)</label>
                              <div className="add-drawer-input-icon">
                                <FaRupeeSign />
                                <input
                                  type="number"
                                  min="0.01"
                                  step="0.01"
                                  value={
                                    isGlobalFeeAvailable
                                      ? String(globalFee)
                                      : editManualFee
                                  }
                                  disabled={isGlobalFeeAvailable}
                                  onChange={(e) =>
                                    setEditManualFee(e.target.value)
                                  }
                                />
                              </div>
                            </div>

                            <div className="ex-edit-actions">
                              <button
                                type="button"
                                className="ex-btn-cancel"
                                onClick={cancelEdit}
                                disabled={editSaving}
                              >
                                Cancel
                              </button>

                              <button
                                type="button"
                                className="ex-btn-save"
                                onClick={() => saveEdit(slot)}
                                disabled={editSaving}
                              >
                                {editSaving ? "Saving..." : "Save"}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="ex-slot-time">
                              <FaClock />
                              {hhmm(slot.start_time)} - {hhmm(slot.end_time)}
                            </div>

                            <div className="ex-slot-meta">
                              <span>
                                <FaRupeeSign /> {fee ?? "-"} Fees
                              </span>

                              {slot.break_minutes ? (
                                <span>
                                  <FaCoffee /> {slot.break_minutes} min break
                                </span>
                              ) : null}
                            </div>

                            {isBookedSlot(slot) && (
                              <div className="slot-card-patient">
                                <FaUserCircle className="patient-icon" />
                                <span>{slot.booked_by.patient_name}</span>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })}

                  {/* ---------- NEW SLOTS ---------- */}
                  {addSlots.length > 0 && (
                    <div className="add-drawer-block">
                      <label className="add-drawer-label">
                        Consultation Fee (₹)
                      </label>

                      {isGlobalFeeAvailable && (
                        <div className="global-fee-info">
                          <FaInfoCircle />
                          Global Fee: ₹{globalFee.toFixed(2)}
                        </div>
                      )}

                      <div className="add-drawer-input-icon">
                        <FaRupeeSign />
                        <input
                          type="number"
                          min="0.01"
                          step="0.01"
                          placeholder="Enter consultation fee"
                          value={
                            isGlobalFeeAvailable
                              ? String(globalFee)
                              : addManualFee
                          }
                          disabled={isGlobalFeeAvailable}
                          onChange={(e) => setAddManualFee(e.target.value)}
                        />
                      </div>

                      <small className="consultation-fee-hint">
                        {isGlobalFeeAvailable
                          ? "Fee is controlled by the global policy."
                          : "Global fee is zero. Enter the fee manually."}
                      </small>
                    </div>
                  )}

                  {addSlots.map((slot, index) => (
                    <div className="add-drawer-slot-card" key={slot.id}>
                      <div className="add-drawer-slot-head">
                        <strong>New Slot {index + 1}</strong>

                        <button
                          type="button"
                          className="add-drawer-slot-delete"
                          onClick={() => removeAddSlot(slot.id)}
                          title="Remove slot"
                        >
                          <FaTrash />
                        </button>
                      </div>

                      <div className="add-drawer-time-grid">
                        <div className="add-drawer-field">
                          <label>Start Time</label>

                          <div className="add-drawer-input-icon">
                            <FaClock />
                            <input
                              type="time"
                              value={slot.startTime}
                              onChange={(e) =>
                                updateAddSlot(slot.id, e.target.value)
                              }
                            />
                          </div>
                        </div>

                        <div className="add-drawer-field">
                          <label>End Time</label>

                          <div className="add-drawer-input-icon">
                            <FaClock />
                            <input
                              type="time"
                              value={addMinutes(slot.startTime, slotDuration)}
                              readOnly
                              disabled
                              tabIndex={-1}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="add-drawer-duration">
                        <FaInfoCircle />
                        Each slot is {slotDuration} minutes
                      </div>
                    </div>
                  ))}

                  <button
                    type="button"
                    className="add-drawer-add-another"
                    onClick={addAnotherSlot}
                  >
                    <FaPlus />{" "}
                    {hasExisting || addSlots.length
                      ? "Add Another Slot"
                      : "Add Slot"}
                  </button>

                  {/* ---------- REPEAT ---------- */}
                  {addSlots.length > 0 && (
                    <div className="add-drawer-repeat">
                      <label className="add-drawer-checkbox">
                        <input
                          type="checkbox"
                          checked={repeatEnabled}
                          onChange={(e) => handleRepeatToggle(e.target.checked)}
                        />
                        <span>Repeat these slots weekly</span>
                      </label>

                      {repeatEnabled && (
                        <div className="add-drawer-repeat-box">
                          <label className="add-drawer-label">Repeat on</label>

                          <div className="add-drawer-weekdays">
                            {WEEKDAYS.map((d) => (
                              <button
                                type="button"
                                key={d.value}
                                className={`add-drawer-weekday ${
                                  repeatDays.includes(d.value) ? "active" : ""
                                }`}
                                onClick={() => toggleRepeatDay(d.value)}
                              >
                                {d.label}
                              </button>
                            ))}
                          </div>

                          <label className="add-drawer-label">End Date</label>

                          <div className="add-drawer-input-icon">
                            <FaCalendarAlt />
                            <input
                              type="date"
                              min={drawerDate}
                              value={repeatUntil}
                              onChange={(e) => setRepeatUntil(e.target.value)}
                            />
                          </div>

                          {repeatDays.length > 0 && repeatUntil && (
                            <div className="add-drawer-repeat-summary">
                              <FaCheck />
                              Repeats on{" "}
                              {WEEKDAYS.filter((d) =>
                                repeatDays.includes(d.value)
                              )
                                .map((d) => d.label)
                                .join(", ")}{" "}
                              until {prettyDate(repeatUntil)} (
                              {generatedSchedule.length} dates)
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="add-drawer-footer">
              <button
                type="button"
                className="add-drawer-cancel"
                onClick={closeDrawer}
                disabled={addSaving || editSaving}
              >
                Cancel
              </button>

              {hasExisting && totalSlotsToSave === 0 ? (
                <button
                  type="button"
                  className="add-drawer-save"
                  onClick={closeDrawer}
                >
                  <FaCheck /> Done
                </button>
              ) : (
                <button
                  type="button"
                  className="add-drawer-save"
                  onClick={handleAddSlots}
                  disabled={addSaving || totalSlotsToSave === 0}
                >
                  {addSaving ? (
                    "Saving..."
                  ) : (
                    <>
                      <FaCheck />
                      {hasExisting
                        ? `Update Slots (${totalSlotsToSave} new)`
                        : `Save ${totalSlotsToSave} Slot(s)`}
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =====================================
          SLOT / APPOINTMENT DETAILS MODAL
      ===================================== */}

      {detailSlot &&
        (() => {
          const b = detailSlot.booked_by;
          const state = getSlotState(detailSlot, detailSlot.date < todayStr);
          const canManage =
            !b && state === "available" && detailSlot.date >= todayStr;

          return (
            <div
              className="appt-overlay"
              onMouseDown={(e) =>
                e.target === e.currentTarget && setDetailSlot(null)
              }
            >
              <div className="appt-modal">
                <div className="appt-head">
                  <div>
                    <h2>{b ? "Appointment Details" : "Slot Details"}</h2>
                    <p>
                      {b
                        ? "View and manage appointment information"
                        : "This slot has no appointment"}
                    </p>
                  </div>

                  <button
                    type="button"
                    className="add-drawer-close"
                    onClick={() => setDetailSlot(null)}
                  >
                    <FaTimes />
                  </button>
                </div>

                <div className="appt-summary">
                  <div>
                    <small>Date</small>
                    <strong>{prettyLongDate(detailSlot.date)}</strong>
                  </div>

                  <div>
                    <small>Time</small>
                    <strong>
                      {hhmm(detailSlot.start_time)} -{" "}
                      {hhmm(detailSlot.end_time)}
                    </strong>
                  </div>

                  <div>
                    <small>Consultation Type</small>
                    <strong className="appt-cap">
                      <FaVideo /> {detailSlot.consultation_type}
                    </strong>
                  </div>

                  <div>
                    <small>Amount</small>
                    <strong>₹{detailSlot.amount}</strong>
                  </div>

                  <div>
                    <small>Status</small>
                    <strong className="appt-cap">
                      <span className={`appt-dot ${state}`} />
                      {state}
                    </strong>
                  </div>
                </div>

                {b ? (
                  <>
                    <h3 className="appt-sub">
                      <FaUserCircle /> Patient Information
                    </h3>

                    <div className="appt-patient">
                      <div className="appt-patient-name">{b.patient_name}</div>
                      <div className="appt-row">
                        Phone: {b.phone_number || "-"}
                      </div>
                      <div className="appt-row">Email: {b.email || "-"}</div>
                      <div className="appt-row">
                        Concern: {b.concern || "-"}
                      </div>
                      <div className="appt-row">
                        Appointment ID: {b.appointment_id}
                      </div>
                      <div className="appt-row">
                        Status:{" "}
                        <span className={`status ${state}`}>{state}</span>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="appt-empty">
                    <FaInfoCircle /> No patient has booked this slot.
                  </div>
                )}

                {detailSlot.status_history?.length > 0 && (
                  <>
                    <h3 className="appt-sub">
                      <FaClock /> Timeline
                    </h3>

                    <ul className="appt-timeline">
                      {detailSlot.status_history.map((h, i) => (
                        <li key={i}>
                          <strong>{h.event}</strong>
                          <span>
                            {h.done_by} • {prettyDateTime(h.at)}
                          </span>
                          {h.reason && <em>{h.reason}</em>}
                        </li>
                      ))}
                    </ul>
                  </>
                )}

                {canManage && (
                  <div className="appt-actions">
                    <button
                      type="button"
                      className="add-drawer-save"
                      onClick={() => {
                        const d = detailSlot.date;
                        setDetailSlot(null);
                        handleCellClick(d);
                      }}
                    >
                      <FaEdit /> Edit / Delete Slot
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

      {/* =====================================
          DELETE CONFIRMATION MODAL
      ===================================== */}

      {deletingSlot && (
        <div className="calendar-delete-overlay" onClick={closeDeleteModal}>
          <div
            className="calendar-delete-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <h2>Are you sure you want to delete this Slot?</h2>

            <div className="calendar-delete-actions">
              <button
                type="button"
                className="calendar-delete-yes"
                onClick={handleDeleteSlot}
                disabled={deleting}
              >
                {deleting ? "Deleting..." : "Yes"}
              </button>

              <button
                type="button"
                className="calendar-delete-no"
                onClick={closeDeleteModal}
                disabled={deleting}
              >
                No
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BookedSlotsCalendar;
