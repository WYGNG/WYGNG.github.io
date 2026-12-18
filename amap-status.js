// Never pass through a provider response. It can include request URLs,
// addresses and credentials. Only these diagnostic groups may reach the UI.
export function routeIssue(result) {
  const info=(String(result?.info ?? result?.message ?? result ?? "")+" "+(result?.infocode ?? "")).toUpperCase();
  if (/INVALID_USER_SCODE/.test(info)) return "auth-security";
  if (/INVALID_USER_DOMAIN|\b10006\b/.test(info)) return "auth-domain";
  if (/INVALID_USER_IP|\b10005\b/.test(info)) return "auth-ip";
  if (/INVALID_USER_SIGNATURE|\b10007\b/.test(info)) return "auth-signature";
  if (/USERKEY_PLAT_NOMATCH/.test(info)) return "auth-platform";
  if (/INVALID_USER_KEY|USER_KEY_RECYCLED|INVALID_PARAMS_KEY|\b10001\b/.test(info)) return "auth-key";
  if (/INSUFFICIENT_PRIVILEGES|SERVICE_NOT_AVAILABLE|NO_AUTH|\b10002\b/.test(info)) return "auth-permission";
  if (/OVER_LIMIT|QUOTA|TOO_FREQUENT|LIMIT_EXCEEDED|\b10003\b/.test(info)) return "quota";
  if (/TIMEOUT|NETWORK|NOT_SUPPORT|SERVICE_RESPONSE_ERROR/.test(info)) return "network";
  return "route";
}

export const issues={
  "auth-security":"高德未通过安全密钥校验（INVALID_USER_SCODE）。",
  "auth-domain":"高德未允许地图页面所在域名 wygng.github.io（INVALID_USER_DOMAIN）。",
  "auth-ip":"高德未允许当前请求的 IP（INVALID_USER_IP）。",
  "auth-signature":"高德签名校验失败（INVALID_USER_SIGNATURE）。",
  "auth-platform":"高德 Key 与所调用的平台不匹配（USERKEY_PLAT_NOMATCH）。",
  "auth-key":"高德 Key 无效或已停用。",
  "auth-permission":"此 Key 暂无所选出行方式的路线权限。",
  auth:"高德未授权当前应用使用路线服务。",
  quota:"高德路线服务已达调用限额。",
  network:"高德服务暂时没有响应。",
  route:"高德未返回符合所选出行方式的路线。"
};
