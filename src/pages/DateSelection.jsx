
import { useState } from "react";
import { CalendarDays, Clock, MapPin, Heart } from "lucide-react";
import { motion } from "framer-motion";
import "./DateSelection.css";

function DateSelection({ fromName, toName }) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [location, setLocation] = useState("");
  const [message, setMessage] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  // Get today's date using the visitor's local timezone
  const today = (() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  })();

  const confirmDate = (event) => {
    event.preventDefault();

    if (!date || !time || !location.trim()) {
      alert("Please fill in the date, time and location! 💗");
      return;
    }

    const dateDetails = {
      from: fromName,
      to: toName,
      date,
      time,
      location: location.trim(),
      message: message.trim(),
      confirmedAt: new Date().toISOString(),
    };

    // Temporary browser storage until we connect the backend
    localStorage.setItem(
      `littleDate_${fromName}_${toName}`,
      JSON.stringify(dateDetails)
    );

    setConfirmed(true);
  };

  const formattedDate = date
    ? new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "";

  return (
    <main className="date-page">
      <motion.section
        className="date-card"
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        {!confirmed ? (
          <>
            <div className="date-bunny">🐰💗</div>

            <p className="date-label">
              A LITTLE YES FROM {toName?.toUpperCase()}
            </p>

            <h1>Let's plan our date!</h1>

            <p className="date-description">
              {fromName}, {toName} said YES!
              <br />
              Now it's time to plan something lovely. ♡
            </p>

            <form onSubmit={confirmDate}>
              <label>
                <CalendarDays size={17} />
                When should we meet?
              </label>

              <input
                type="date"
                min={today}
                value={date}
                onChange={(event) => setDate(event.target.value)}
                required
              />

              <label>
                <Clock size={17} />
                What time?
              </label>

              <input
                type="time"
                value={time}
                onChange={(event) => setTime(event.target.value)}
                required
              />

              <label>
                <MapPin size={17} />
                Where should we go?
              </label>

              <input
                type="text"
                placeholder="Our favourite place..."
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                required
              />

              <label>
                <Heart size={17} />
                A little message (optional)
              </label>

              <textarea
                placeholder="Something you'd like me to know..."
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                rows={3}
              />

              <button type="submit" className="confirm-date-button">
                CONFIRM OUR DATE ♡
              </button>
            </form>
          </>
        ) : (
          <motion.div
            className="date-success"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="date-bunny">🥹💕</div>

            <p className="date-label">IT'S OFFICIAL!</p>

            <h1>It's a DATE!</h1>

            <p>
              {fromName} and {toName}, your little plan is official!
            </p>

            <div className="date-summary">
              <p>
                <CalendarDays size={17} />
                {formattedDate}
              </p>

              <p>
                <Clock size={17} />
                {time}
              </p>

              <p>
                <MapPin size={17} />
                {location}
              </p>

              {message && (
                <p>
                  <Heart size={17} />
                  {message}
                </p>
              )}
            </div>

            <p className="date-love">
              Can't wait to see you both! ♡
            </p>

            <div className="success-decoration">✦ ♡ ✧</div>
          </motion.div>
        )}
      </motion.section>
    </main>
  );
}

export default DateSelection;
