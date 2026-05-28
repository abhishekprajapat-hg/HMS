function getDashboardDataForRole(roleLabel) {
  return (req, res) => {
    res.status(200).json({
      status: 'ok',
      message: `${roleLabel} dashboard access granted.`,
      dashboard: {
        role: req.auth.role,
        userId: req.auth.userId,
      },
    })
  }
}

module.exports = {
  getDashboardDataForRole,
}
