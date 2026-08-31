const SeatMap = ({
  seats,
  selectedSeats = [],
  selectedSeat = "",
  onSeatSelect,
}) => {
  const isSelected = (seatNumber) => {
    return selectedSeats.includes(seatNumber) || selectedSeat === seatNumber;
  };

  return (
    <div className="seat-map">
      {seats.map((seat) => {
        const selected = isSelected(seat.seatNumber);

        return (
          <button
            key={seat.seatNumber}
            type="button"
            className={`seat ${
              seat.status === "AVAILABLE" ? "available" : "occupied"
            } ${selected ? "selected" : ""}`}
            disabled={seat.status !== "AVAILABLE"}
            onClick={() => onSeatSelect(seat)}
          >
            {seat.seatNumber}
          </button>
        );
      })}
    </div>
  );
};

export default SeatMap;
