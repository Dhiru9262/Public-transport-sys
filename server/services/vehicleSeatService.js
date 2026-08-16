const generateSeatNumbers = (totalSeats) => {
  const seats = [];

  for (let i = 1; i <= totalSeats; i++) {
    seats.push(String(i));
  }

  return seats;
};

module.exports = {
  generateSeatNumbers,
};
