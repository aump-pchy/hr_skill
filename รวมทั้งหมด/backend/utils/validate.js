function required(body, fields) {
    const missing = fields.filter((f) => body[f] === undefined || body[f] === null || String(body[f]).trim() === '');
    return missing.length ? `กรุณากรอก: ${missing.join(', ')}` : null;
}

function isValidScore(score, evalType) {
    const num = Number(score);
    if (!Number.isInteger(num)) return false;
    if (evalType === 'scale_4') return num >= 1 && num <= 4;
    if (evalType === 'yes_no') return num === 0 || num === 1;
    return false;
}

export { required, isValidScore };