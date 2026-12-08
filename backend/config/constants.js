const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];
const VISIT_TYPES = ['in-person', 'video'];
// Order matters: status can only move forward along this list.
const STATUS_FLOW = ['booked', 'checked-in', 'in-consultation', 'completed'];
const ALL_STATUSES = [...STATUS_FLOW, 'cancelled'];

// fee = consultationFee, or 80% of it for a video visit (nearest rupee)
function computeFee(consultationFee, visitType) {
  return visitType === 'video' ? Math.round(consultationFee * 0.8) : consultationFee;
}

module.exports = { TIME_SLOTS, VISIT_TYPES, STATUS_FLOW, ALL_STATUSES, computeFee };
