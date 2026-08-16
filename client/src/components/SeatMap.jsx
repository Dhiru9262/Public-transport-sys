const SeatMap = ({ seats, selectedSeat, onSeatSelect }) => {
  const getSeatClass = (seat) => {
    if (selectedSeat === seat.seatNumber) {
      return "bus-seat selected";
    }

    if (seat.status === "BOOKED") {
      return "bus-seat booked";
    }

    if (seat.status === "LOCKED") {
      return "bus-seat locked";
    }

    return "bus-seat available";
  };

  return (
    <div className="seat-map-wrapper">
      <div className="bus">
        {/* DRIVER AREA */}

        <div className="driver-area">
          <div className="steering-wheel">◎</div>

          <span>Driver</span>
        </div>

        {/* SEATS */}

        <div className="seat-grid">
          {seats.map((seat) => (
            <button
              key={seat.seatNumber}
              type="button"
              className={getSeatClass(seat)}
              disabled={seat.status !== "AVAILABLE"}
              onClick={() => onSeatSelect(seat)}
            >
              <span className="seat-number">{seat.seatNumber}</span>

              <span className="seat-status">
                {selectedSeat === seat.seatNumber ? "Selected" : seat.status}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* LEGEND */}

      <div className="seat-legend">
        <div>
          <span className="legend-dot available-dot" />
          Available
        </div>

        <div>
          <span className="legend-dot selected-dot" />
          Selected
        </div>

        <div>
          <span className="legend-dot booked-dot" />
          Booked
        </div>

        <div>
          <span className="legend-dot locked-dot" />
          Temporarily Locked
        </div>
      </div>
    </div>
  );
};

export default SeatMap;
