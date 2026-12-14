import SwiftUI
import UIKit

@main
struct SuperSearchLiteApp: App {
    var body: some Scene {
        WindowGroup {
            ContentView()
        }
    }
}

struct SearchRecord: Identifiable, Codable, Hashable {
    let id: String
    let title: String
    let snippet: String
    let source: String
    let url: String
    let collectedAt: Date
}

@MainActor
final class SearchStore: ObservableObject {
    @Published var query = ""
    @Published var results: [SearchRecord] = []
    @Published var saved: [SearchRecord] = []
    @Published var isLoading = false
    @Published var status = "输入关键词开始搜索。"

    private let storageKey = "supersearch.saved.v1"

    init() {
        if let data = UserDefaults.standard.data(forKey: storageKey),
           let records = try? JSONDecoder().decode([SearchRecord].self, from: data) {
            saved = records
        }
    }

    func search() async {
        let term = query.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !term.isEmpty else { status = "请先输入关键词。"; return }
        isLoading = true
        status = "正在查询公开来源…"
        defer { isLoading = false }

        async let wiki = fetchWikipedia(term)
        async let crossref = fetchCrossref(term)
        let outcomes = await (wiki, crossref)
        results = Array(Set(outcomes.0 + outcomes.1)).sorted { $0.title < $1.title }
        status = "搜索完成：\(results.count) 条。来源结果仍需人工核验。"
        if results.isEmpty { status = "没有可用结果。请更换关键词或稍后重试。" }
    }

    private func fetchWikipedia(_ term: String) async -> [SearchRecord] {
        var components = URLComponents(string: "https://zh.wikipedia.org/w/api.php")!
        components.queryItems = [
            URLQueryItem(name: "action", value: "query"),
            URLQueryItem(name: "list", value: "search"),
            URLQueryItem(name: "srsearch", value: term),
            URLQueryItem(name: "srlimit", value: "10"),
            URLQueryItem(name: "format", value: "json")
        ]
        guard let url = components.url else { return [] }
        do {
            let (data, _) = try await URLSession.shared.data(from: url)
            let root = try JSONSerialization.jsonObject(with: data) as? [String: Any]
            let query = root?["query"] as? [String: Any]
            let items = query?["search"] as? [[String: Any]] ?? []
            return items.compactMap { item in
                guard let title = item["title"] as? String,
                      let pageID = item["pageid"] as? Int else { return nil }
                let raw = (item["snippet"] as? String ?? "")
                    .replacingOccurrences(of: "<[^>]+>", with: "", options: .regularExpression)
                return SearchRecord(
                    id: "wiki:\(pageID)", title: title, snippet: raw,
                    source: "Wikipedia",
                    url: "https://zh.wikipedia.org/?curid=\(pageID)",
                    collectedAt: Date()
                )
            }
        } catch { return [] }
    }

    private func fetchCrossref(_ term: String) async -> [SearchRecord] {
        var components = URLComponents(string: "https://api.crossref.org/works")!
        components.queryItems = [
            URLQueryItem(name: "query", value: term),
            URLQueryItem(name: "rows", value: "10"),
            URLQueryItem(name: "select", value: "DOI,title,author,published,URL,type")
        ]
        guard let url = components.url else { return [] }
        do {
            let (data, _) = try await URLSession.shared.data(from: url)
            let root = try JSONSerialization.jsonObject(with: data) as? [String: Any]
            let message = root?["message"] as? [String: Any]
            let items = message?["items"] as? [[String: Any]] ?? []
            return items.compactMap { item in
                guard let titles = item["title"] as? [String],
                      let title = titles.first, !title.isEmpty else { return nil }
                let doi = item["DOI"] as? String ?? UUID().uuidString
                let urlString = item["URL"] as? String ?? "https://doi.org/\(doi)"
                let authors = (item["author"] as? [[String: Any]] ?? []).prefix(3).compactMap {
                    [$0["given"] as? String, $0["family"] as? String].compactMap { $0 }.joined(separator: " ")
                }.joined(separator: ", ")
                return SearchRecord(
                    id: "doi:\(doi)", title: title,
                    snippet: authors,
                    source: "Crossref", url: urlString, collectedAt: Date()
                )
            }
        } catch { return [] }
    }

    func save(_ record: SearchRecord) {
        guard !saved.contains(where: { $0.id == record.id }) else { return }
        saved.insert(record, at: 0)
        if let data = try? JSONEncoder().encode(saved) {
            UserDefaults.standard.set(data, forKey: storageKey)
        }
    }

    func exportCSV() -> URL? {
        let rows = [["title", "snippet", "source", "url", "collectedAt"]] + saved.map {
            [$0.title, $0.snippet, $0.source, $0.url, ISO8601DateFormatter().string(from: $0.collectedAt)]
        }
        let csv = rows.map { row in
            row.map { "\"" + $0.replacingOccurrences(of: "\"", with: "\"\"") + "\"" }
                .joined(separator: ",")
        }.joined(separator: "\n")
        let url = FileManager.default.temporaryDirectory.appendingPathComponent("supersearch-saved.csv")
        do {
            try ("\u{FEFF}" + csv).write(to: url, atomically: true, encoding: .utf8)
            return url
        } catch { return nil }
    }
}

struct ContentView: View {
    @StateObject private var store = SearchStore()
    @State private var shareFile: ExportFile?

    var body: some View {
        NavigationStack {
            List {
                Section("搜索公开信息") {
                    TextField("输入关键词", text: $store.query)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                    Button {
                        Task { await store.search() }
                    } label: {
                        HStack {
                            if store.isLoading { ProgressView() }
                            Text(store.isLoading ? "搜索中…" : "搜索 Wikipedia + Crossref")
                        }
                    }
                    .disabled(store.isLoading)
                    Text(store.status).font(.footnote).foregroundStyle(.secondary)
                }

                Section("结果（\(store.results.count)）") {
                    ForEach(store.results) { record in
                        VStack(alignment: .leading, spacing: 6) {
                            Text(record.title).font(.headline)
                            Text(record.source).font(.caption).foregroundStyle(.tint)
                            if !record.snippet.isEmpty {
                                Text(record.snippet).font(.subheadline).foregroundStyle(.secondary)
                            }
                            Link("打开来源", destination: URL(string: record.url)!)
                            Button("保存到本机") { store.save(record) }
                                .font(.subheadline)
                        }
                        .padding(.vertical, 4)
                    }
                }

                Section("本机已保存（\(store.saved.count)）") {
                    if store.saved.isEmpty {
                        Text("暂无保存记录").foregroundStyle(.secondary)
                    }
                    ForEach(store.saved) { record in
                        VStack(alignment: .leading) {
                            Text(record.title).font(.subheadline)
                            Text(record.source).font(.caption).foregroundStyle(.secondary)
                        }
                    }
                    if !store.saved.isEmpty {
                        Button("导出 CSV") { shareFile = store.exportCSV().map { ExportFile(url: $0) } }
                    }
                }
            }
            .navigationTitle("SuperSearch Lite")
            .sheet(item: $shareFile) { file in
                ShareSheet(items: [file.url])
            }
        }
    }
}

struct ExportFile: Identifiable {
    let url: URL
    var id: String { url.absoluteString }
}

struct ShareSheet: UIViewControllerRepresentable {
    let items: [Any]
    func makeUIViewController(context: Context) -> UIActivityViewController {
        UIActivityViewController(activityItems: items, applicationActivities: nil)
    }
    func updateUIViewController(_ controller: UIActivityViewController, context: Context) {}
}

