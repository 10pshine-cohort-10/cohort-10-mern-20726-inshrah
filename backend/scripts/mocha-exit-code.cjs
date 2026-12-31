const getMochaExitCode = (result) => {
  if (
    !result ||
    result.error ||
    !Number.isInteger(result.status) ||
    result.status < 0
  ) {
    return 1;
  }

  return result.status;
};

module.exports = getMochaExitCode;
