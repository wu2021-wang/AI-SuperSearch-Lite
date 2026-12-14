const queryInput = document.querySelector("#query");
const searchButton = document.querySelector("#searchButton");
const statusLine = document.querySelector("#status");

searchButton.addEventListener("click", () => {
  const query = queryInput.value.trim();
  if (!query) {
    statusLine.textContent = "请先输入搜索关键词。";
    queryInput.focus();
    return;
  }
  statusLine.textContent = "界面已接收查询：“" + query + "”。当前版本尚未连接搜索服务，因此没有发出网络请求或生成搜索结果。";
});

queryInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") searchButton.click();
});
