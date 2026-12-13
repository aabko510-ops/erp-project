async function getAttendance() {
  return await window.api.getAttendance();
}

async function saveAttendance(data) {
  return await window.api.saveAttendance(data);
}

async function deleteAttendance(id) {
  return await window.api.deleteAttendance(id);
}