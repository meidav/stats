import SwiftUI
import WidgetKit

/// Must match APP_GROUP in src/lib/widgetSnapshot.ts and ios.entitlements in app.json.
private let appGroup = "group.org.playtracker.app"

private let bgColor = Color(red: 0.063, green: 0.008, blue: 0.275)  // #100246
private let inkColor = Color.white
private let accentOrange = Color(red: 0.976, green: 0.451, blue: 0.086)  // #F97316
private let winGreen = Color(red: 0.204, green: 0.827, blue: 0.600)  // #34D399
private let lossRose = Color(red: 0.984, green: 0.443, blue: 0.522)  // #FB7185

struct Standing: Codable {
  let n: String  // player
  let w: Int  // wins
  let l: Int  // losses
  let p: Int  // win percent, 0...100
  let r: Int  // rank
}

struct TodayLeader: Codable {
  let n: String
  let w: Int
  let l: Int
}

/// What the app last wrote. The widget never calls the API or holds a login.
struct Snapshot {
  var leagueName: String?
  var sportName: String?
  var top: [Standing]
  var todayGames: Int
  var todayLeader: TodayLeader?

  static func load(now: Date = Date()) -> Snapshot {
    let d = UserDefaults(suiteName: appGroup)

    var top: [Standing] = []
    if let json = d?.string(forKey: "top"), let data = json.data(using: .utf8),
      let decoded = try? JSONDecoder().decode([Standing].self, from: data)
    {
      top = decoded
    }

    // Today's numbers only count if they were written today.
    var games = 0
    var leader: TodayLeader?
    if d?.string(forKey: "todayDay") == dayString(now) {
      games = (d?.object(forKey: "todayGames") as? NSNumber)?.intValue ?? 0
      if let json = d?.string(forKey: "todayLeader"), let data = json.data(using: .utf8) {
        leader = try? JSONDecoder().decode(TodayLeader.self, from: data)
      }
    }
    return Snapshot(
      leagueName: d?.string(forKey: "leagueName"),
      sportName: d?.string(forKey: "sportName"),
      top: top,
      todayGames: games,
      todayLeader: leader
    )
  }

  static func dayString(_ date: Date) -> String {
    let f = DateFormatter()
    f.calendar = Calendar(identifier: .gregorian)
    f.locale = Locale(identifier: "en_US_POSIX")
    f.dateFormat = "yyyy-MM-dd"
    return f.string(from: date)
  }
}

struct StandingsEntry: TimelineEntry {
  let date: Date
  let snapshot: Snapshot
}

struct StandingsProvider: TimelineProvider {
  func placeholder(in context: Context) -> StandingsEntry {
    StandingsEntry(
      date: Date(),
      snapshot: Snapshot(
        leagueName: "Sunday League", sportName: "Vollis",
        top: [
          Standing(n: "Alex", w: 14, l: 3, p: 82, r: 1),
          Standing(n: "Sam", w: 12, l: 5, p: 71, r: 2),
          Standing(n: "Jordan", w: 10, l: 7, p: 59, r: 3),
          Standing(n: "Riley", w: 8, l: 9, p: 47, r: 4),
        ],
        todayGames: 5, todayLeader: TodayLeader(n: "Alex", w: 3, l: 0)))
  }

  func getSnapshot(in context: Context, completion: @escaping (StandingsEntry) -> Void) {
    completion(context.isPreview ? placeholder(in: context) : StandingsEntry(date: Date(), snapshot: .load()))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<StandingsEntry>) -> Void) {
    let now = Date()
    var entries = [StandingsEntry(date: now, snapshot: .load(now: now))]
    // At midnight "today" resets, so the games line clears even if the app is not opened.
    if let midnight = Calendar.current.date(
      byAdding: .day, value: 1, to: Calendar.current.startOfDay(for: now))
    {
      entries.append(StandingsEntry(date: midnight, snapshot: .load(now: midnight.addingTimeInterval(1))))
    }
    // The app also reloads this whenever a league loads.
    completion(Timeline(entries: entries, policy: .atEnd))
  }
}

struct StandingsView: View {
  let entry: StandingsEntry
  @Environment(\.widgetFamily) private var family

  private var snap: Snapshot { entry.snapshot }
  private var isSmall: Bool { family == .systemSmall }

  private var todayText: String {
    if snap.todayGames == 0 { return "No games today yet" }
    return snap.todayGames == 1 ? "1 game today" : "\(snap.todayGames) games today"
  }

  private var header: some View {
    HStack(spacing: 6) {
      Image("logo")
        .resizable()
        .scaledToFit()
        .frame(width: 20, height: 20)
      VStack(alignment: .leading, spacing: 0) {
        Text(snap.leagueName ?? "PlayTracker")
          .font(.system(size: 13, weight: .semibold))
          .foregroundStyle(inkColor.opacity(0.85))
          .lineLimit(1)
        if let sport = snap.sportName, !sport.isEmpty, snap.leagueName != nil {
          Text(sport)
            .font(.system(size: 11, weight: .medium))
            .foregroundStyle(inkColor.opacity(0.55))
            .lineLimit(1)
        }
      }
      Spacer(minLength: 0)
    }
  }

  private func row(_ s: Standing) -> some View {
    HStack(spacing: 6) {
      Text("\(s.r)")
        .font(.system(size: 13, weight: .bold))
        .foregroundStyle(accentOrange)
        .frame(width: 16, alignment: .leading)
      Text(s.n)
        .font(.system(size: 14, weight: .semibold))
        .foregroundStyle(inkColor)
        .lineLimit(1)
      Spacer(minLength: 4)
      Text("\(s.w)-\(s.l)")
        .font(.system(size: 13, weight: .medium))
        .foregroundStyle(inkColor.opacity(0.7))
      Text("\(s.p)%")
        .font(.system(size: 13, weight: .semibold))
        .foregroundStyle(s.p >= 50 ? winGreen : lossRose)
        .frame(width: 40, alignment: .trailing)
    }
  }

  private var footer: some View {
    HStack(spacing: 5) {
      Image(systemName: "calendar")
        .font(.system(size: 12, weight: .semibold))
        .foregroundStyle(accentOrange)
      Text(todayText)
        .font(.system(size: 12, weight: .semibold))
        .foregroundStyle(inkColor)
        .lineLimit(1)
      if !isSmall, let leader = snap.todayLeader {
        Text("· \(leader.n) \(leader.w)-\(leader.l)")
          .font(.system(size: 12, weight: .medium))
          .foregroundStyle(inkColor.opacity(0.7))
          .lineLimit(1)
      }
      Spacer(minLength: 0)
    }
  }

  var body: some View {
    VStack(alignment: .leading, spacing: 6) {
      header

      if snap.top.isEmpty {
        Spacer(minLength: 0)
        Text(snap.leagueName == nil ? "Open PlayTracker" : "No games yet")
          .font(.system(size: 15, weight: .semibold))
          .foregroundStyle(inkColor.opacity(0.85))
        Spacer(minLength: 0)
      } else if isSmall {
        if let first = snap.top.first {
          Text(first.n)
            .font(.system(size: 20, weight: .bold))
            .foregroundStyle(inkColor)
            .lineLimit(1)
            .minimumScaleFactor(0.7)
          HStack(spacing: 6) {
            Text("\(first.w)-\(first.l)")
              .font(.system(size: 15, weight: .semibold))
              .foregroundStyle(inkColor.opacity(0.8))
            Text("\(first.p)%")
              .font(.system(size: 15, weight: .bold))
              .foregroundStyle(first.p >= 50 ? winGreen : lossRose)
          }
          Text("Leading")
            .font(.system(size: 11, weight: .semibold))
            .foregroundStyle(accentOrange)
        }
        Spacer(minLength: 0)
        footer
      } else {
        VStack(alignment: .leading, spacing: 4) {
          ForEach(Array(snap.top.prefix(4).enumerated()), id: \.offset) { _, s in
            row(s)
          }
        }
        Spacer(minLength: 0)
        footer
      }
    }
    .containerBackground(for: .widget) { bgColor }
    .widgetURL(URL(string: "playtracker://"))
  }
}

struct StandingsWidget: Widget {
  let kind = "StandingsWidget"

  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: StandingsProvider()) { entry in
      StandingsView(entry: entry)
    }
    .configurationDisplayName("Standings")
    .description("The last league you viewed: top players and today's games.")
    .supportedFamilies([.systemSmall, .systemMedium])
  }
}
