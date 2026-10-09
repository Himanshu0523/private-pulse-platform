exports.isUnderCapacity = (currentCount, maxCapacity = 100) => {
  return currentCount < maxCapacity;
};
