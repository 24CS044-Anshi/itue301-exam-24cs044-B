export default function DoctorPanel() {
  return (
    <main className="page">
      <h1>Doctor panel</h1>
      <div className="placeholder">
        Status updates (booked → checked-in → in-consultation → completed) will appear here.
        <br />
        API: <code>PATCH /api/v1/appointments/:id/status</code>
      </div>
    </main>
  );
}
