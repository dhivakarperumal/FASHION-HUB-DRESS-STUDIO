function addBusinessDays(startDate, businessDays) {
  const date = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
  let remainingDays = businessDays;

  while (remainingDays > 0) {
    date.setDate(date.getDate() + 1);
    const weekday = date.getDay();
    if (weekday !== 0 && weekday !== 6) remainingDays -= 1;
  }

  return date;
}

export function getBusinessDayDeliveryWindow(startDate = new Date(), minimumDays = 3, maximumDays = 5) {
  if (!(startDate instanceof Date) || Number.isNaN(startDate.getTime())) {
    throw new RangeError("Delivery estimate start date must be a valid date.");
  }
  if (!Number.isInteger(minimumDays) || !Number.isInteger(maximumDays) ||
      minimumDays < 0 || maximumDays < minimumDays) {
    throw new RangeError("Delivery estimate must use a valid business-day range.");
  }

  return {
    earliestDate: addBusinessDays(startDate, minimumDays),
    latestDate: addBusinessDays(startDate, maximumDays),
  };
}

export function formatBusinessDayDeliveryWindow(startDate = new Date()) {
  const { earliestDate, latestDate } = getBusinessDayDeliveryWindow(startDate);
  const options = {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  };

  return `${earliestDate.toLocaleDateString(undefined, options)} – ${latestDate.toLocaleDateString(undefined, options)}`;
}
