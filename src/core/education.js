/** Номер семестра по дате: осенний идёт с сентября по январь, весенний с февраля по август. */
export function semesterOf(startYear, date) {
  const y = date.getFullYear(), m = date.getMonth() + 1;
  if (m >= 9) return (y - startYear) * 2 + 1;
  return m === 1 ? (y - startYear) * 2 - 1 : (y - startYear) * 2;
}

export function educationTitle({ place, startYear, semesters }, date) {
  const now = semesterOf(startYear, date);
  return now > semesters ? `${place}, выпускник` : `${place}, семестр ${Math.max(1, now)} из ${semesters}`;
}
