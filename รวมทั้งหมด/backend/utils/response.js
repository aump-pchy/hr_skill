function ok(res, data = null, message = 'สำเร็จ', code = 200) {
    return res.status(code).json({ status: 'success', message, data });
}

function fail(res, code, message) {
    return res.status(code).json({ status: 'error', message, data: null });
}

export { ok, fail };