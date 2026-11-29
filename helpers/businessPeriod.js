function getCurrentBusinessPeriod(date = new Date()) {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: 'numeric'
    }).formatToParts(date);

    const year = Number(parts.find(part => part.type === 'year').value);
    const month = Number(parts.find(part => part.type === 'month').value);

    return { year, month };
}

module.exports = getCurrentBusinessPeriod;
