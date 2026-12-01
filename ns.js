// NS_Checkin.js for Quantumult X
// Author: 凉心 (Modified for QX)
// Date: 2026-03-31

const NS_HEADER_KEY = "NS_Headers";
const TITLE = "NS 签到";

if (typeof $request !== "undefined") {
  const NEED_KEYS = [
    "Connection",
    "Accept-Encoding",
    "Priority",
    "Content-Type",
    "Origin",
    "refract-sign",
    "User-Agent",
    "refract-key",
    "Sec-Fetch-Mode",
    "Cookie",
    "Host",
    "Referer",
    "Accept-Language",
    "Accept"
  ];
  const picked = {};

  for (const k in $request.headers) {
    const originalKey = NEED_KEYS.find(key => key.toLowerCase() === k.toLowerCase());
    if (originalKey) picked[originalKey] = $request.headers[k];
  }

  if (Object.keys(picked).length === 0) {
    console.log("[NS] picked headers empty");
    $notify(TITLE, "获取失败", "未获取到 Headers，请重试");
  } else if ($prefs.setValueForKey(JSON.stringify(picked), NS_HEADER_KEY)) {
    console.log("[NS] saved picked headers: " + JSON.stringify(picked));
    $notify(TITLE, "获取成功", "Headers 已持久化保存");
  } else {
    $notify(TITLE, "保存失败", "写入持久化存储失败，请检查配置");
  }
  $done({});
} else {
  const raw = $prefs.valueForKey(NS_HEADER_KEY);
  if (!raw) {
    $notify(TITLE, "无法签到", "本地没有已保存的 Headers，请先访问一次个人页面");
    $done();
  }

  let savedHeaders = {};
  try {
    savedHeaders = JSON.parse(raw);
  } catch (e) {
    console.log("[NS] parse error: " + e);
    $notify(TITLE, "无法签到", "本地 Headers 数据损坏，请重新抓取");
    $done();
  }

  const headers = {
    "Connection": savedHeaders["Connection"] || `keep-alive`,
    "Accept-Encoding": savedHeaders["Accept-Encoding"] || `gzip, deflate, br`,
    "Priority": savedHeaders["Priority"] || `u=3, i`,
    "Content-Type": savedHeaders["Content-Type"] || `text/plain;charset=UTF-8`,
    "Origin": savedHeaders["Origin"] || `https://www.nodeseek.com`,
    "refract-sign": savedHeaders["refract-sign"] || ``,
    "User-Agent": savedHeaders["User-Agent"] || `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7.2 Mobile/15E148 Safari/604.1`,
    "refract-key": savedHeaders["refract-key"] || ``,
    "Sec-Fetch-Mode": savedHeaders["Sec-Fetch-Mode"] || `cors`,
    "Cookie": savedHeaders["Cookie"] || ``,
    "Host": savedHeaders["Host"] || `www.nodeseek.com`,
    "Referer": savedHeaders["Referer"] || `https://www.nodeseek.com/sw.js?v=0.3.33`,
    "Accept-Language": savedHeaders["Accept-Language"] || `zh-CN,zh-Hans;q=0.9`,
    "Accept": savedHeaders["Accept"] || `*/*`,
  };

  const myRequest = {
    url: `https://www.nodeseek.com/api/attendance?random=true`,
    method: "POST",
    headers: headers,
    body: ""
  };

  $task.fetch(myRequest).then(
    response => {
      const status = response.statusCode;
      const body = response.body;
      let msg = body || "无返回内容";

      try {
        msg = JSON.parse(body).message || msg;
      } catch (e) {}

      console.log(`[NS签到] 状态码: ${status} | 响应内容: ${msg}`);

      if (status >= 200 && status < 300) {
        $notify(TITLE, "签到成功 🍗", msg);
      } else if (status === 500 && (msg.includes("已完成签到") || msg.includes("重复操作"))) {
        $notify(TITLE, "今日已签到 🍗", "今天已经领过鸡腿啦，明天再来吧~");
      } else if (status === 403) {
        $notify(TITLE, "403 风控", `暂时被风控，稍后再试\n内容：${msg}`);
      } else {
        $notify(TITLE, `${status} 异常`, msg);
      }
      $done();
    },
    reason => {
      console.log(`[NS签到] request error: ${reason.error}`);
      $notify(TITLE, "请求错误", String(reason.error));
      $done();
    }
  );
}
