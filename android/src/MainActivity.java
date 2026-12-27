package com.quantumx.quorum;

import android.app.*;
import android.content.*;
import android.graphics.*;
import android.graphics.drawable.*;
import android.net.Uri;
import android.os.*;
import android.text.InputType;
import android.text.TextUtils;
import android.view.*;
import android.widget.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;
import org.json.*;

public class MainActivity extends Activity {
  static final int BG = 0xff0b0c14, PANEL = 0xff171923, EDGE = 0xff2a2c3c, FG = 0xfff6f5ff,
                   DIM = 0xffa6a9be, PURP = 0xffbea6ff, MINT = 0xff54e8bd, RED = 0xffff869b,
                   FADE = 0xff29243f, GOLD = 0xffffca78;
  static final String[] NAMES = {"Trend", "Momentum", "Volume", "Close location", "Recovery"};
  static final String[] RULES = {
      "The close is compared with the mean of 50 sessions. A higher close supports entry.",
      "The close is compared with five sessions earlier. A rise supports and a fall opposes.",
      "Volume above the preceding 20-session median gives the direction of the day's move a vote. "
      + "Otherwise it stays neutral.",
      "A close in the top quarter of the daily range supports entry. The bottom quarter opposes.",
      "Of the declines in 20 completed pairs, how often was the drop fully reversed the next day? "
      + "At least 60% supports, at most 40% opposes. Fewer than five declines is neutral."};
  static final String[] PERIOD = {"final", "validation", "development"},
                        YEARS = {"2023–25", "2021–22", "2016–20"},
                        TABS = {"Replay", "Factor lab", "Results", "Evidence", "Audit"};
  static final String SITE = "https://codejedix.github.io/quorum-quantumx/",
                      YT = "https://youtu.be/edIv4YOz38I";
  JSONObject data, summary;
  JSONArray days, tests, months, trades, paths;
  SharedPreferences prefs;
  LinearLayout root, body;
  ScrollView scroll;
  int period, day, tab, mute, window = 1, chartMode, evMode, month, filter, offset, speed = 1,
                              bin = -1;
  String query = "", pending;
  boolean candles, playing;
  int epoch;
  Handler ui = new Handler(Looper.getMainLooper());
  static final int W = -1, H = -2;
  static String f(String format, Object... args) {
    return String.format(Locale.US, format, args);
  }
  static String pct(double v) {
    return f("%+.2f%%", v * 100);
  }
  static String num(double v) {
    return f("%,.2f", v);
  }
  static int tone(double v) {
    return v == 0 ? DIM : v > 0 ? MINT : RED;
  }
  static JSONObject at(JSONArray a, int i) {
    return a.optJSONObject(i);
  }
  JSONObject d() {
    return at(days, day);
  }
  String date(int i) {
    return at(days, i).optString("date");
  }
  String pretty(String date) {
    return LocalDate.parse(date).format(DateTimeFormatter.ofPattern("dd MMM yyyy", Locale.US));
  }
  int dp(float n) {
    return Math.round(n * getResources().getDisplayMetrics().density);
  }
  String read(String file) throws IOException {
    try (InputStream in = getAssets().open(file);
        ByteArrayOutputStream out = new ByteArrayOutputStream()) {
      copy(in, out);
      return out.toString("UTF-8");
    }
  }
  void copy(InputStream in, OutputStream out) throws IOException {
    byte[] buf = new byte[32768];
    for (int n; (n = in.read(buf)) > 0;) out.write(buf, 0, n);
  }
  void toast(String msg) {
    Toast.makeText(this, msg, Toast.LENGTH_SHORT).show();
  }
  public void onCreate(Bundle saved) {
    super.onCreate(saved);
    prefs = getSharedPreferences("study", MODE_PRIVATE);
    root = col();
    root.setBackgroundColor(BG);
    setContentView(root);
    if (Build.VERSION.SDK_INT >= 35)
      root.setOnApplyWindowInsetsListener((v, in) -> {
        Insets p = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
        v.setPadding(p.left, p.top, p.right, p.bottom);
        return in;
      });
    period = prefs.getInt("period", 0);
    day = prefs.getInt("day", -1);
    if (saved != null) {
      tab = saved.getInt("tab");
      mute = saved.getInt("mute");
      month = saved.getInt("month");
      chartMode = saved.getInt("mode");
      pending = saved.getString("pending");
    }
    load(period, day);
  }
  protected void onSaveInstanceState(Bundle b) {
    super.onSaveInstanceState(b);
    b.putInt("tab", tab);
    b.putInt("mute", mute);
    b.putInt("month", month);
    b.putInt("mode", chartMode);
    b.putString("pending", pending);
  }
  void load(int which, int selected) {
    stop();
    int gen = ++epoch;
    root.removeAllViews();
    LinearLayout splash = col();
    splash.setGravity(Gravity.CENTER);
    root.addView(splash, W, W);
    ImageView logo = new ImageView(this);
    logo.setImageResource(R.drawable.brand);
    splash.addView(logo, dp(108), dp(108));
    logo.setAlpha(.3f);
    logo.animate().alpha(1f).setDuration(350).start();
    splash.addView(txt("Q U O R U M", 23, FG, true));
    gap(splash, 9);
    splash.addView(txt("Loading offline study…", 14, DIM, false));
    new Thread(() -> {
      try {
        JSONObject study = new JSONObject(read(PERIOD[which] + ".json"));
        JSONArray evidence = new JSONArray(read("replications.json"));
        ui.post(() -> {
          if (gen != epoch || isDestroyed())
            return;
          data = study;
          paths = evidence;
          period = which;
          days = data.optJSONArray("daily");
          summary = data.optJSONObject("summary");
          tests = data.optJSONArray("experiments");
          months = data.optJSONArray("months");
          trades = data.optJSONArray("trades");
          day = selected >= 0 && selected < days.length() ? selected : example();
          if (prefs.contains("reopen")) {
            day = find(prefs.getString("reopen", ""));
            prefs.edit().remove("reopen").apply();
          }
          month = Math.min(month, months.length() - 1);
          offset = 0;
          filter = 0;
          query = "";
          screen();
        });
      } catch (Exception e) {
        ui.post(() -> splash.addView(button("Retry loading", true, v -> load(which, selected))));
      }
    }).start();
  }
  int example() {
    for (int i = days.length() - 1; i >= 0; i--) {
      JSONObject o = at(days, i);
      if ("BUY".equals(o.optString("action"))
          && "STAY OUT".equals(o.optJSONArray("alternatives").optString(0)))
        return i;
    }
    return 0;
  }
  LinearLayout col() {
    LinearLayout l = new LinearLayout(this);
    l.setOrientation(LinearLayout.VERTICAL);
    return l;
  }
  LinearLayout row() {
    LinearLayout l = new LinearLayout(this);
    l.setGravity(Gravity.CENTER_VERTICAL);
    return l;
  }
  void pad(View v, int x, int y) {
    v.setPadding(dp(x), dp(y), dp(x), dp(y));
  }
  void gap(LinearLayout l, int h) {
    l.addView(new Space(this), 1, dp(h));
  }
  void space(LinearLayout l, int w) {
    l.addView(new Space(this), dp(w), 1);
  }
  void flex(LinearLayout l, View v) {
    l.addView(v, new LinearLayout.LayoutParams(0, H, 1));
  }
  GradientDrawable bg(int color, int radius, int border) {
    GradientDrawable b = new GradientDrawable();
    b.setColor(color);
    b.setCornerRadius(dp(radius));
    if (border != 0)
      b.setStroke(dp(1), border);
    return b;
  }
  TextView txt(String s, int size, int color, boolean bold) {
    TextView v = new TextView(this);
    v.setText(s);
    v.setTextSize(size);
    v.setTextColor(color);
    v.setTypeface(Typeface.create(bold ? "sans-serif-medium" : "sans-serif", 0));
    v.setIncludeFontPadding(false);
    v.setLineSpacing(dp(2), 1);
    return v;
  }
  TextView label(String s) {
    TextView t = txt(s, 11, DIM, true);
    t.setLetterSpacing(.07f);
    return t;
  }
  TextView button(String s, boolean active, View.OnClickListener cb) {
    TextView v = txt(s, 13, active ? BG : FG, true);
    pad(v, 10, 10);
    v.setMinHeight(dp(43));
    v.setGravity(Gravity.CENTER);
    v.setBackground(new RippleDrawable(android.content.res.ColorStateList.valueOf(0x55ffffff),
        bg(active ? PURP : EDGE, 13, 0), null));
    v.setOnClickListener(cb);
    v.setFocusable(true);
    return v;
  }
  void title(String s, String sub) {
    body.addView(txt(s, 27, FG, true));
    if (sub != null) {
      gap(body, 4);
      body.addView(txt(sub, 13, DIM, false));
    }
  }
  LinearLayout card(String title) {
    gap(body, 14);
    LinearLayout l = col();
    pad(l, 16, 16);
    l.setBackground(bg(PANEL, 20, EDGE));
    body.addView(l, W, H);
    if (title != null) {
      l.addView(txt(title, 17, FG, true));
      gap(l, 10);
    }
    return l;
  }
  void hint(LinearLayout l, String s) {
    gap(l, 7);
    l.addView(txt(s, 13, DIM, false));
  }
  void detail(LinearLayout l, String a, String b, int color) {
    LinearLayout r = row();
    pad(r, 0, 6);
    flex(r, txt(a, 13, DIM, false));
    r.addView(txt(b, 14, color, true));
    l.addView(r, W, H);
  }
  void rule(LinearLayout l) {
    gap(l, 8);
    View v = new View(this);
    v.setBackgroundColor(EDGE);
    l.addView(v, W, dp(1));
    gap(l, 8);
  }
  interface Pick {
    void use(int j);
  }
  void options(String title, String[] labels, Pick pick) {
    stop();
    new AlertDialog.Builder(this)
        .setTitle(title)
        .setItems(labels, (d, j) -> pick.use(j))
        .setNegativeButton("Close", null)
        .show();
  }
  void strip(LinearLayout l, String[] items, int sel, Pick cb) {
    LinearLayout r = row();
    l.addView(r, W, H);
    for (int i = 0; i < items.length; i++) {
      int j = i;
      if (i > 0)
        space(r, 5);
      TextView v = button(items[i], sel == i, z -> cb.use(j));
      pad(v, 2, 8);
      v.setTextSize(12);
      v.setAutoSizeTextTypeUniformWithConfiguration(
          9, 12, 1, android.util.TypedValue.COMPLEX_UNIT_SP);
      v.setMaxLines(1);
      flex(r, v);
    }
  }
  void action(LinearLayout l, String s, boolean highlight, Runnable fn) {
    gap(l, 9);
    l.addView(button(s, highlight, v -> fn.run()), W, H);
  }
  void nav(int i) {
    stop();
    tab = i;
    screen();
  }
  void screen() {
    prefs.edit().putInt("period", period).putInt("day", day).apply();
    root.removeAllViews();
    LinearLayout hdr = row();
    pad(hdr, 15, 9);
    ImageView icon = new ImageView(this);
    icon.setImageResource(R.drawable.brand);
    hdr.addView(icon, dp(36), dp(36));
    space(hdr, 4);
    TextView name = txt("QUORUM", 16, FG, true);
    name.setLetterSpacing(.09f);
    flex(hdr, name);
    TextView periodMenu = button(tab == 3 ? "200 runs" : YEARS[period] + "  ▾", false, v -> {
      if (tab == 3)
        about();
      else
        options("Study period",
            new String[] {"Final test   ·   2023–25", "Validation   ·   2021–22",
                "Development   ·   2016–20"},
            j -> {
              month = 0;
              load(j, -1);
            });
    });
    hdr.addView(periodMenu);
    space(hdr, 7);
    TextView more = button("•••", false, v -> menu());
    more.setContentDescription("Study menu");
    hdr.addView(more);
    root.addView(hdr, W, H);
    scroll = new ScrollView(this);
    scroll.setVerticalScrollBarEnabled(false);
    root.addView(scroll, new LinearLayout.LayoutParams(W, 0, 1));
    body = col();
    pad(body, 16, 10);
    scroll.addView(body, new ScrollView.LayoutParams(W, H));
    switch (tab) {
      case 0:
        replay();
        break;
      case 1:
        lab();
        break;
      case 2:
        results();
        break;
      case 3:
        evidence();
        break;
      default:
        audit();
    }
    gap(body, 22);
    TextView foot = txt("FICTIONAL DATA    /    EDUCATIONAL SIMULATION", 10, DIM, true);
    foot.setGravity(Gravity.CENTER);
    body.addView(foot, W, H);
    gap(body, 24);
    LinearLayout bar = row();
    bar.setBackgroundColor(0xff12131e);
    pad(bar, 4, 6);
    for (int i = 0; i < 5; i++) {
      int j = i;
      LinearLayout item = col();
      item.setGravity(Gravity.CENTER_HORIZONTAL);
      pad(item, 0, 6);
      boolean sel = i == tab;
      if (sel)
        item.setBackground(bg(FADE, 15, 0));
      int color = sel ? PURP : DIM;
      item.addView(new Glyph(i, color), dp(23), dp(23));
      gap(item, 4);
      TextView caption = txt(TABS[i], 11, color, true);
      caption.setGravity(Gravity.CENTER);
      item.addView(caption, W, H);
      item.setOnClickListener(v -> nav(j));
      item.setFocusable(true);
      flex(bar, item);
    }
    root.addView(bar, W, H);
  }
  class Glyph extends View {
    int kind, color;
    Glyph(int k, int c) {
      super(MainActivity.this);
      kind = k;
      color = c;
    }
    protected void onDraw(Canvas c) {
      c.scale(getWidth() / 24f, getHeight() / 24f);
      Paint p = new Paint(1);
      p.setColor(color);
      p.setStrokeWidth(1.8f);
      p.setStrokeCap(Paint.Cap.ROUND);
      p.setStyle(Paint.Style.STROKE);
      if (kind == 0) {
        c.drawCircle(12, 12, 9, p);
        p.setStyle(Paint.Style.FILL);
        Path t = new Path();
        t.moveTo(10, 7.6f);
        t.lineTo(16.6f, 12);
        t.lineTo(10, 16.4f);
        t.close();
        c.drawPath(t, p);
      }
      if (kind == 1) {
        for (int i = 0; i < 3; i++) {
          int y = 5 + i * 7, x = i == 1 ? 15 : 8;
          c.drawLine(3, y, x - 3, y, p);
          c.drawLine(x + 3, y, 21, y, p);
          c.drawCircle(x, y, 2.6f, p);
        }
      }
      if (kind == 2) {
        c.drawLine(3, 20, 21, 20, p);
        c.drawLine(4, 4, 4, 20, p);
        c.drawLines(new float[] {5, 15, 10, 9, 10, 9, 14, 13, 14, 13, 21, 5}, p);
      }
      if (kind == 3) {
        for (int i = 0; i < 4; i++) {
          float x = 4 + i * 5;
          c.drawLine(x, new int[] {13, 7, 4, 11}[i], x, 20, p);
        }
      }
      if (kind == 4) {
        c.drawRoundRect(4, 2, 20, 22, 3, 3, p);
        for (int i = 0; i < 3; i++) c.drawLine(8, 7 + 5 * i, 16, 7 + 5 * i, p);
      }
    }
  }
  void stop() {
    playing = false;
    ui.removeCallbacks(tick);
  }
  Runnable tick = new Runnable() {
    public void run() {
      if (!playing)
        return;
      if (day < days.length() - 1)
        day++;
      if (day == days.length() - 1)
        playing = false;
      screen();
      if (playing)
        ui.postDelayed(this, 1400 / speed);
    }
  };
  protected void onPause() {
    super.onPause();
    if (playing) {
      stop();
      screen();
    }
  }
  protected void onDestroy() {
    epoch++;
    stop();
    super.onDestroy();
  }
  public void onBackPressed() {
    if (playing) {
      stop();
      screen();
    } else if (tab != 0)
      nav(0);
    else
      super.onBackPressed();
  }
  void jump(int i) {
    stop();
    day = Math.max(0, Math.min(days.length() - 1, i));
    tab = 0;
    screen();
  }
  void chooseDate() {
    stop();
    LocalDate date = LocalDate.parse(date(day));
    DatePickerDialog picker = new DatePickerDialog(this, (v, y, m, z) -> {
      String s = LocalDate.of(y, m + 1, z).toString();
      jump(find(s));
    }, date.getYear(), date.getMonthValue() - 1, date.getDayOfMonth());
    picker.getDatePicker().setMinDate(java.sql.Date.valueOf(date(0)).getTime());
    picker.getDatePicker().setMaxDate(java.sql.Date.valueOf(date(days.length() - 1)).getTime());
    picker.show();
  }
  int find(String d) {
    int i = 0;
    while (i < days.length() - 1 && date(i).compareTo(d) < 0) i++;
    return i;
  }
  void dateRow() {
    LinearLayout line = row();
    gap(body, 10);
    body.addView(line, W, H);
    TextView prev = button("‹", false, v -> jump(day - 1));
    prev.setTextSize(21);
    prev.setContentDescription("Previous session");
    line.addView(prev, dp(43), dp(44));
    space(line, 6);
    flex(line, button(pretty(date(day)) + "    ▾", false, v -> chooseDate()));
    space(line, 6);
    TextView next = button("›", false, v -> jump(day + 1));
    next.setTextSize(21);
    next.setContentDescription("Next session");
    line.addView(next, dp(43), dp(44));
    prev.setEnabled(day > 0);
    next.setEnabled(day < days.length() - 1);
    prev.setAlpha(day == 0 ? .25f : 1);
    next.setAlpha(day == days.length() - 1 ? .25f : 1);
    space(line, 6);
    String key = "pin" + period + date(day);
    boolean on = prefs.getBoolean(key, false);
    TextView pin = button(on ? "★" : "☆", on, v -> {
      prefs.edit().putBoolean(key, !on).apply();
      toast(on ? "Removed from saved dates" : "Date saved on this phone");
      screen();
    });
    pin.setContentDescription(on ? "Unsave date" : "Save date");
    pin.setTextSize(18);
    line.addView(pin, dp(43), dp(44));
  }
  void graph(LinearLayout l, int kind) {
    gap(l, 8);
    TextView tip = txt(kind == 0 ? "Drag across the chart to choose a session"
                                 : "Touch the chart to inspect a date",
        11, DIM, false);
    l.addView(new Graph(kind, tip), W, dp(155));
    gap(l, 4);
    l.addView(tip);
  }
  class Graph extends View {
    int kind, start, end, idx = -1;
    double lo = Double.MAX_VALUE, hi = -Double.MAX_VALUE, maxVol = 1;
    double[] x1, x2;
    TextView tip;
    Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
    Graph(int k, TextView info) {
      super(MainActivity.this);
      kind = k;
      tip = info;
      end = k == 0 ? day : days.length() - 1;
      start = k == 0 ? Math.max(0, day - new int[] {20, 62, 125, 251}[window]) : 0;
      x1 = new double[end - start + 1];
      if (k == 1 || k == 2 || k == 4)
        x2 = new double[x1.length];
      for (int i = start; i <= end; i++) {
        JSONObject o = at(days, i);
        int j = i - start;
        x1[j] = o.optDouble(k == 0 ? "close" : k == 3 ? "drawdown" : "value");
        if (x2 != null)
          x2[j] = k == 2 ? o.optDouble("benchmark")
                         : at(tests, k == 4 ? 5 : mute).optJSONArray("curve").optDouble(i);
        maxVol = Math.max(maxVol, o.optDouble("volume"));
        lo = Math.min(lo, k == 0 && candles ? o.optDouble("low") : x1[j]);
        hi = Math.max(hi, k == 0 && candles ? o.optDouble("high") : x1[j]);
        if (x2 != null) {
          lo = Math.min(lo, x2[j]);
          hi = Math.max(hi, x2[j]);
        }
      }
      if (hi == lo) {
        hi += 1;
        lo -= 1;
      }
      setContentDescription(k == 0 ? "Session chart" : "Account chart");
    }
    float x(int j) {
      return dp(5) + (getWidth() - dp(10)) * (j / (float) Math.max(1, end - start));
    }
    float y(double n) {
      return dp(8) + (float) ((hi - n) / (hi - lo)) * (getHeight() - dp(kind == 0 ? 44 : 16));
    }
    void line(Canvas c, double[] a, int color, boolean shade) {
      Path path = new Path();
      for (int i = 0; i < a.length; i++) {
        if (i == 0)
          path.moveTo(x(i), y(a[i]));
        else
          path.lineTo(x(i), y(a[i]));
      }
      p.setColor(color);
      p.setStrokeWidth(dp(1.6f));
      p.setStyle(Paint.Style.STROKE);
      p.setStrokeJoin(Paint.Join.ROUND);
      c.drawPath(path, p);
      p.setStyle(Paint.Style.FILL);
      if (shade) {
        Path area = new Path(path);
        area.lineTo(x(a.length - 1), y(lo));
        area.lineTo(x(0), y(lo));
        area.close();
        p.setShader(
            new LinearGradient(0, 0, 0, y(lo), 0x66553fa6, 0x00553fa6, Shader.TileMode.CLAMP));
        c.drawPath(area, p);
        p.setShader(null);
      }
      c.drawCircle(x(a.length - 1), y(a[a.length - 1]), dp(3), p);
    }
    protected void onDraw(Canvas c) {
      p.setStrokeWidth(1);
      p.setColor(0xff34354a);
      for (int i = 0; i < 5; i++) {
        float yy = y(lo + (hi - lo) * i / 4);
        c.drawLine(0, yy, getWidth(), yy, p);
      }
      if (kind == 0)
        for (int i = start; i <= end; i++) {
          JSONObject o = at(days, i);
          float xx = x(i - start), w = Math.max(1, getWidth() * .56f / x1.length);
          int color = o.optDouble("close") >= o.optDouble("open") ? MINT : RED;
          p.setColor(color);
          p.setAlpha(105);
          c.drawRect(xx - w / 2, getHeight() - (float) (o.optDouble("volume") / maxVol) * dp(23),
              xx + w / 2, getHeight(), p);
          p.setColor(color);
          if (candles) {
            c.drawLine(xx, y(o.optDouble("high")), xx, y(o.optDouble("low")), p);
            float a = y(o.optDouble("open")), b = y(o.optDouble("close"));
            c.drawRect(xx - w / 2, Math.min(a, b), xx + w / 2, Math.max(a, b) + 1, p);
          }
          if (!o.optString("fill").isEmpty()) {
            p.setColor("BUY".equals(o.optString("fill")) ? MINT : RED);
            c.drawCircle(xx, y(x1[i - start]), dp(3), p);
          }
        }
      if (kind != 0 || !candles)
        line(c, x1, kind == 3 ? RED : PURP, true);
      if (x2 != null)
        line(c, x2, GOLD, false);
      if (idx >= 0) {
        p.setColor(FG);
        p.setStrokeWidth(dp(1));
        c.drawLine(x(idx), 0, x(idx), getHeight(), p);
        c.drawCircle(x(idx), y(x1[idx]), dp(4), p);
      }
    }
    public boolean onTouchEvent(MotionEvent e) {
      if (e.getAction() == MotionEvent.ACTION_DOWN) {
        getParent().requestDisallowInterceptTouchEvent(true);
        stop();
      }
      idx = Math.max(0,
          Math.min(x1.length - 1,
              Math.round((e.getX() - dp(5)) * (end - start) / (getWidth() - dp(10)))));
      tip.setText(pretty(date(idx + start)) + "   ·   " + (kind == 3 ? pct(x1[idx]) : num(x1[idx]))
          + (x2 == null ? "" : "  /  " + num(x2[idx])));
      invalidate();
      if (e.getAction() == MotionEvent.ACTION_UP && kind == 0)
        jump(start + idx);
      return true;
    }
  }
  void replay() {
    title("Decision replay", "Lumen Systems    /    Fictional daily data");
    dateRow();
    JSONObject o = d();
    String a = o.optString("action");
    double price = o.optDouble("close");
    LinearLayout l = card(null);
    LinearLayout r = row();
    l.addView(r, W, H);
    flex(r, txt(num(price), 29, FG, true));
    if (day > 0) {
      double delta = price / at(days, day - 1).optDouble("close") - 1;
      r.addView(txt(pct(delta) + "  1D", 14, tone(delta), true));
    }
    gap(l, 9);
    strip(l, new String[] {"1M", "3M", "6M", "1Y", candles ? "Line" : "Candles"}, window, j -> {
      stop();
      if (j == 4)
        candles = !candles;
      else
        window = j;
      screen();
    });

    graph(l, 0);
    gap(l, 10);
    strip(l,
        new String[] {
            playing ? "Pause" : "▶  Play", speed + "×", (day + 1) + " / " + days.length()},
        playing ? 0 : -1, j -> {
          if (j == 2) {
            chooseDate();
            return;
          }
          if (j == 1) {
            speed = speed == 4 ? 1 : speed * 2;
            screen();
            return;
          }
          if (playing)
            stop();
          else {
            if (day == days.length() - 1)
              day = 0;
            playing = true;
            ui.postDelayed(tick, 1400 / speed);
          }
          screen();
        });
    l = card(null);
    JSONArray votes = o.optJSONArray("votes");
    int yes = 0, no = 0;
    for (int j = 0; j < 5; j++) {
      int k = votes.optInt(j);
      if (k > 0)
        yes++;
      else if (k < 0)
        no++;
    }
    l.addView(label("SIMULATED DECISION"));
    gap(l, 6);
    r = row();
    l.addView(r, W, H);
    flex(r, txt(a, 24, a.equals("BUY") ? MINT : a.equals("SELL") ? RED : PURP, true));
    r.addView(txt(yes + " support  ·  " + no + " oppose", 12, DIM, true));
    hint(l, o.optString("reason"));
    if (!o.optString("fill").isEmpty())
      detail(
          l, "Fill at close", o.optString("fill") + "  ·  " + num(o.optDouble("fee")) + " fee", FG);
    action(l, "Run flip test   →", true, () -> {
      mute = 0;
      for (int i = 0; i < 5; i++)
        if (!o.optJSONArray("alternatives").optString(i).equals(a)) {
          mute = i;
          break;
        }
      nav(1);
    });
    for (int i = 0; i < 5; i++) {
      int j = i, k = votes.optInt(i);
      rule(l);
      r = row();
      l.addView(r, W, H);
      LinearLayout info = col();
      flex(r, info);
      info.addView(txt(NAMES[i], 14, FG, true));
      gap(info, 3);
      info.addView(txt(o.optJSONArray("labels").optString(i), 12, DIM, false));
      r.addView(
          txt(new String[] {"Oppose", "Neutral", "Support"}[k + 1] + "  ›", 13, tone(k), true));
      r.setOnClickListener(v -> {
        stop();
        new AlertDialog.Builder(this)
            .setTitle(NAMES[j])
            .setMessage(RULES[j])
            .setPositiveButton("Mute in lab",
                (dd, id) -> {
                  mute = j;
                  nav(1);
                })
            .setNegativeButton("Close", null)
            .show();
      });
    }
    l = card("Account at close");
    detail(l, "Account", num(o.optDouble("value")), FG);
    detail(l, "Cash", num(o.optDouble("cash")), FG);
    detail(l, "Drawdown", pct(o.optDouble("drawdown")), RED);
    for (int i = 0; i < trades.length(); i++) {
      int j = i;
      JSONObject tr = at(trades, i);
      if (find(tr.optString("entry")) - 1 <= day && find(tr.optString("exit")) >= day) {
        action(l, "Trace this position", false, () -> trace(j));
        break;
      }
    }
    action(l, "Share this replay", false, this::share);
    action(l, "Watch the full walkthrough", false, () -> movie(false));
  }
  void lab() {
    title("Factor lab", pretty(date(day)) + "   ·   Mute one vote at a time");
    LinearLayout l = card("Which signal would you remove?");
    strip(l, new String[] {"Trend", "Momentum", "Volume"}, mute, j -> {
      mute = j;
      screen();
    });
    gap(l, 6);
    strip(l, new String[] {"Close location", "Recovery"}, mute - 3, j -> {
      mute = j + 3;
      screen();
    });
    rule(l);
    l.addView(
        txt(d().optString("action") + "   →   " + d().optJSONArray("alternatives").optString(mute),
            22, PURP, true));
    hint(l,
        "Only " + NAMES[mute].toLowerCase(Locale.US)
            + " is muted. The starting position is unchanged.");
    hint(l, RULES[mute]);
    action(l, "Show a deciding vote", false, () -> {
      day = example();
      mute = 0;
      screen();
    });
    JSONObject trial = at(tests, mute);
    l = card("Across the full period");
    detail(l, "Original return", pct(summary.optDouble("rate")), PURP);
    detail(l, "Without " + NAMES[mute], pct(trial.optDouble("rate")), GOLD);
    detail(l, "Decisions changed", "" + trial.optInt("changed"), FG);
    detail(l, "Closed positions", summary.optInt("count") + "  →  " + trial.optInt("count"), FG);
    graph(l, 1);
    hint(l,
        "Purple shows the original account. Gold shows the repeated study without this vote. Later "
        + "positions and fees can change.");
    l = card("Compare all omissions");
    for (int i = 0; i < 5; i++) {
      JSONObject e = at(tests, i);
      detail(l, NAMES[i], pct(e.optDouble("rate")) + "   /   " + e.optInt("changed") + " changes",
          i == mute ? PURP : FG);
    }
  }
  int worst() {
    int k = 0;
    for (int j = 1; j < trades.length(); j++)
      if (at(trades, j).optDouble("pct") < at(trades, k).optDouble("pct"))
        k = j;
    return k;
  }
  void trace(int index) {
    stop();
    JSONObject tr = at(trades, index);
    int enter = find(tr.optString("entry")), exit = find(tr.optString("exit"));
    LinearLayout l = col();
    pad(l, 20, 12);
    l.addView(txt(pct(tr.optDouble("pct")) + "    ·    " + tr.optInt("duration") + " sessions", 18,
        tone(tr.optDouble("pct")), true));
    hint(l, tr.optString("reason"));
    int[] dates = {enter - 1, enter, exit - 1, exit};
    String[] names = {"Entry vote", "Entry fill", "Exit vote", "Exit fill"};
    AlertDialog dialog = new AlertDialog.Builder(this)
                             .setTitle("Position " + (index + 1) + " of " + trades.length())
                             .setNegativeButton("Close", null)
                             .create();
    for (int j = 0; j < 4; j++) {
      if (j == 2 && at(days, exit).optBoolean("forced"))
        continue;
      int i = Math.max(0, dates[j]);
      action(l, names[j] + "    ·    " + pretty(date(i)) + "   ›", false, () -> {
        dialog.dismiss();
        jump(i);
      });
    }
    detail(l, "Fees", num(at(days, enter).optDouble("fee") + at(days, exit).optDouble("fee")), FG);
    detail(l, "Net change", num(tr.optDouble("net")), FG);
    gap(l, 8);
    strip(l, new String[] {"‹ Previous", "Next ›"}, -1, j -> {
      int n = index + (j == 0 ? -1 : 1);
      if (n < 0 || n >= trades.length()) {
        toast("End of list");
        return;
      }
      dialog.dismiss();
      trace(n);
    });
    ScrollView v = new ScrollView(this);
    v.addView(l);
    dialog.setView(v);
    dialog.show();
  }
  void results() {
    title("Results", "Account history after simulated fees");
    LinearLayout l = card(null);
    strip(l, new String[] {"Value", "Drawdown", "Double cost"}, chartMode, j -> {
      chartMode = j;
      screen();
    });
    gap(l, 12);
    l.addView(
        label(new String[] {"NET RETURN", "MAXIMUM DRAWDOWN", "DOUBLE-COST RETURN"}[chartMode]));
    double value = chartMode == 0 ? summary.optDouble("rate")
        : chartMode == 1          ? summary.optDouble("drawdown")
                                  : at(tests, 5).optDouble("rate");
    l.addView(txt(pct(value), 29, tone(value), true));
    graph(l, 2 + chartMode);
    hint(l,
        new String[] {"Purple shows the simulated account. Gold shows buy and hold.",
            "Decline from the previous account peak.",
            "Gold doubles the fee from 0.05% to 0.10% per side. Purple is the original."}
            [chartMode]);
    l = card("Risk and cost checks");
    detail(l, "Total fees", num(summary.optDouble("fees")), FG);
    detail(l, "Winning positions", summary.optInt("wins") + " / " + trades.length(), FG);
    detail(l, "Months meeting 0.5%", summary.optInt("hits") + " / " + months.length(), FG);
    detail(l, "Losses beyond 2%", "" + summary.optInt("breaches"), RED);
    detail(l, "5% account halt", summary.optBoolean("halted") ? "Triggered" : "Not triggered", FG);
    hint(l, "A simulated exit happens at the next close. The loss can exceed the trigger.");
    action(l, "Investigate worst loss", true, () -> trace(worst()));
    l = card("Monthly returns");
    JSONObject m = at(months, month);
    action(
        l, m.optString("month") + "    ·    " + pct(m.optDouble("rate")) + "     ▾", false, () -> {
          String[] labels = new String[months.length()];
          for (int j = 0; j < labels.length; j++) {
            JSONObject o = at(months, j);
            labels[j] = o.optString("month") + "     " + pct(o.optDouble("rate"))
                + (o.optBoolean("met") ? "    ✓" : "");
          }
          options("Select month   ·   ✓ met target", labels, j -> {
            month = j;
            int y = scroll.getScrollY();
            screen();
            scroll.post(() -> scroll.scrollTo(0, y));
          });
        });
    detail(l, "Net units", num(m.optDouble("net")), FG);
    int total = 0;
    for (int j = 0; j < trades.length(); j++) {
      int i = j;
      JSONObject tr = at(trades, j);
      if (tr.optString("exit").startsWith(m.optString("month"))) {
        total++;
        action(l, "Closed " + tr.optString("exit") + "    " + pct(tr.optDouble("pct")) + "  ›",
            false, () -> trace(i));
      }
    }
    if (total == 0)
      hint(l, "No positions closed this month.");
    action(l, "Replay month", false, () -> jump(find(m.optString("month") + "-01")));
    action(l, "All closed positions", false, () -> {
      String[] rows = new String[trades.length()];
      for (int j = 0; j < rows.length; j++) {
        JSONObject t = at(trades, j);
        rows[j] = t.optString("entry") + "   →   " + t.optString("exit") + "    "
            + pct(t.optDouble("pct"));
      }
      options("Select a position", rows, this::trace);
    });
    action(l, "Save results CSV", false, () -> export("report.csv"));
  }
  void evidence() {
    title("Evidence", "200 extra fictional histories    /    2023–25");
    LinearLayout l = card("Distribution across histories");
    strip(l, new String[] {"Return", "Double cost", "Drawdown"}, evMode, j -> {
      evMode = j;
      bin = -1;
      screen();
    });
    String key = new String[] {"rate", "double", "drawdown"}[evMode];
    int n = paths.length(), halts = 0, positive = 0, lost = 0;
    int[] helps = new int[5];
    double[] vals = new double[n];
    for (int j = 0; j < n; j++) {
      JSONObject x = at(paths, j);
      vals[j] = x.optDouble(key);
      if (x.optBoolean("halted"))
        halts++;
      if (x.optDouble("rate") > 0) {
        positive++;
        if (x.optDouble("double") <= 0)
          lost++;
      }
      for (int k = 0; k < 5; k++)
        if (x.optDouble("rate") > x.optJSONArray("muted").optDouble(k))
          helps[k]++;
    }
    Arrays.sort(vals);
    double step = evMode == 2 ? .005 : .02;
    int low = (int) Math.floor(vals[0] / step);
    int[] counts = new int[(int) Math.floor(vals[n - 1] / step) - low + 1];
    for (double val : vals) counts[(int) Math.floor(val / step) - low]++;
    double ref = evMode == 1 ? at(tests, 5).optDouble("rate") : summary.optDouble(key);
    int orig = (int) Math.floor(ref / step) - low;
    gap(l, 17);
    l.addView(label("MEDIAN"));
    l.addView(txt(pct((vals[99] + vals[100]) / 2), 27, FG, true));
    gap(l, 12);
    LinearLayout r = row();
    r.setGravity(Gravity.BOTTOM);
    l.addView(r, W, dp(129));
    int top = 1;
    for (int v : counts) top = Math.max(top, v);
    for (int i = 0; i < counts.length; i++) {
      int j = i;
      LinearLayout bar = col();
      bar.setGravity(Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL);
      bar.addView(txt("" + counts[i], 10, DIM, false));
      gap(bar, 3);
      View b = new View(this);
      b.setBackground(bg(i == bin ? FG : i == orig ? PURP : i + low < 0 ? RED : MINT, 4, 0));
      bar.addView(b, W, dp(3 + 102f * counts[i] / top));
      bar.setOnClickListener(v -> {
        bin = j;
        screen();
      });
      bar.setContentDescription(counts[i] + " histories from " + pct((i + low) * step));
      pad(bar, 1, 0);
      flex(r, bar);
    }
    detail(l, pct(low * step), pct((low + counts.length) * step), DIM);
    hint(l,
        bin >= 0 ? counts[bin] + " histories from " + pct((bin + low) * step) + " to below "
                + pct((bin + low + 1) * step)
                 : "Tap a bar to inspect its range. Purple marks the original test at " + pct(ref)
                + ".");
    l = card("Across all 200 runs");
    detail(l, "Positive returns", positive + " / 200", MINT);
    detail(l, "Account halts", halts + " / 200", RED);
    detail(l, "Gain lost at double cost", lost + " / 200", FG);
    l = card("When did each vote help?");
    hint(l, "Number of histories in which the full result beat the version without that vote.");
    for (int j = 0; j < 5; j++) detail(l, NAMES[j], helps[j] + " / 200", PURP);
    hint(l,
        "The original history is excluded. These counts describe the fictional generator and "
        + "cannot establish market probabilities.");
    action(l, "Save 200 runs CSV", true, () -> export("histories.csv"));
  }
  static boolean near(double x, double y) {
    return Math.abs(x - y) < .00001;
  }
  boolean[] checks() {
    boolean balances = true, fills = true;
    double fees = 0, m = 0, t = 0;
    String prior = "";
    for (int j = 0; j < days.length(); j++) {
      JSONObject o = at(days, j);
      fees += o.optDouble("fee");
      balances &= near(
          o.optDouble("cash") + o.optDouble("close") * o.optDouble("units"), o.optDouble("value"));
      fills &= o.optBoolean("forced") ? j == days.length() - 1 && "SELL".equals(o.optString("fill"))
                                      : o.optString("fill").equals(prior);
      String a = o.optString("action");
      prior = ("BUY".equals(a) || "SELL".equals(a)) ? a : "";
    }
    for (int j = 0; j < months.length(); j++) m += at(months, j).optDouble("net");
    for (int j = 0; j < trades.length(); j++) t += at(trades, j).optDouble("net");
    double net = summary.optDouble("net");
    JSONObject last = at(days, days.length() - 1);
    return new boolean[] {balances, near(m, net), near(t, net),
        near(fees, summary.optDouble("fees")), fills,
        last.optDouble("units") == 0 && near(last.optDouble("cash"), 10000 + net)};
  }
  void audit() {
    title("Audit trail", "Select a day to reopen its replay.");
    String[] acts = {"All decisions", "BUY", "SELL", "STAY OUT", "HOLD"};
    gap(body, 10);
    strip(body,
        new String[] {acts[filter] + "  ▾", query.isEmpty() ? "Search date" : query + "  ×"}, -1,
        j -> {
          if (j == 0)
            options("Filter by decision", acts, k -> {
              filter = k;
              offset = 0;
              screen();
            });
          else if (!query.isEmpty()) {
            query = "";
            offset = 0;
            screen();
          } else {
            EditText input = new EditText(this);
            input.setHint("YYYY-MM-DD or YYYY-MM");
            input.setSingleLine(true);
            input.setInputType(
                InputType.TYPE_CLASS_DATETIME | InputType.TYPE_DATETIME_VARIATION_DATE);
            new AlertDialog.Builder(this)
                .setTitle("Find a session")
                .setView(input)
                .setPositiveButton("Find",
                    (dd, x) -> {
                      query = input.getText().toString().trim().replace('/', '-');
                      offset = 0;
                      screen();
                    })
                .setNegativeButton("Cancel", null)
                .show();
          }
        });
    List<Integer> matches = new ArrayList<>();
    for (int j = days.length() - 1; j >= 0; j--)
      if (date(j).startsWith(query)
          && (filter == 0 || at(days, j).optString("action").equals(acts[filter])))
        matches.add(j);
    LinearLayout l = card(matches.size() + " sessions");
    int end = Math.min(offset + 6, matches.size());
    if (matches.size() == 0)
      hint(l, "No matching dates. Clear the date or change the filter.");
    for (int j = offset; j < end; j++) {
      int i = matches.get(j);
      JSONObject x = at(days, i);
      String a = x.optString("action");
      LinearLayout r = col();
      l.addView(r, W, H);
      detail(r, date(i), a + "  ›", a.equals("BUY") ? MINT : a.equals("SELL") ? RED : PURP);
      r.addView(
          txt("Close " + num(x.optDouble("close")) + "   ·   Account " + num(x.optDouble("value")),
              12, FG, false));
      r.addView(txt("Fill " + (x.optString("fill").isEmpty() ? "—" : x.optString("fill"))
              + "    /    Fee " + num(x.optDouble("fee")),
          11, DIM, false));
      r.setOnClickListener(v -> jump(i));
      if (j < end - 1)
        rule(l);
    }
    if (matches.size() > 6) {
      gap(l, 12);
      strip(l,
          new String[] {"‹ Prev", (offset / 6 + 1) + " / " + ((matches.size() + 5) / 6), "Next ›"},
          -1, j -> {
            if (j == 0 && offset > 0)
              offset -= 6;
            else if (j == 2 && end < matches.size())
              offset += 6;
            else
              return;
            screen();
          });
    }
    action(l, "Save complete ledger CSV", false, () -> export("ledger.csv"));
    boolean[] ok = checks();
    int count = 0;
    for (boolean b : ok)
      if (b)
        count++;
    l = card("Ledger checks   ·   " + count + " / 6");
    String[] items = {"Cash plus holdings", "Monthly totals", "Closed positions", "Session fees",
        "Fill timing", "Final cash balance"};
    for (int j = 0; j < 6; j++) detail(l, items[j], ok[j] ? "Pass" : "Review", ok[j] ? MINT : RED);
    hint(l,
        "Recomputed on this device from " + days.length()
            + " sessions. Rounding tolerance is 0.00001 unit.");
    l = card("Study archive");
    hint(l, "Seed " + data.optInt("seed") + "   ·   Simulated weekdays only");
    hint(l, "SHA-256    " + data.optString("dataset"));
    action(l, "Save study JSON", false, () -> export(PERIOD[period] + ".json"));
    action(l, "Final test report   ·   PDF", false, () -> export("report.pdf"));
    action(l, "Design & AI log   ·   PDF", false, () -> export("design.pdf"));
    action(l, "Source on GitHub   ↗", false,
        () -> open("https://github.com/CodeJediX/quorum-quantumx"));
  }
  void about() {
    new AlertDialog.Builder(this)
        .setTitle("QUORUM   /   QuantumX")
        .setMessage("A classroom simulation of one fictional stock. No live prices, brokerage or "
                    + "real orders.\n\nThree supporting votes permit entry from cash. Exit "
                    + "triggers include three opposing votes, ten elapsed sessions or a 2% loss. "
                    + "Fills normally happen at the next close. Each entry uses 25% of cash and "
                    + "fees are 0.05% per side. A 5% account decline triggers a halt.\n\nTap a "
                    + "signal for its rule. Star a date to save it here. The site walkthrough uses "
                    + "the same data with a desktop layout. Both videos use AI narration.")
        .setPositiveButton("Got it", null)
        .show();
  }
  void menu() {
    options("QUORUM   /   Study menu",
        new String[] {"Study guide", "Saved dates", "Show a deciding vote", "Share this session",
            "Offline website tour   ·   4:00", "Offline highlights   ·   1:21",
            "Watch on YouTube   ↗", "Open website   ↗"},
        j -> {
          switch (j) {
            case 0:
              about();
              break;
            case 1:
              bookmarks();
              break;
            case 2:
              if (period == 0)
                jump(example());
              else {
                tab = 0;
                load(0, -1);
              }
              break;
            case 3:
              share();
              break;
            case 4:
            case 5:
              movie(j == 5);
              break;
            case 6:
              open(YT);
              break;
            case 7:
              open(SITE);
              break;
          }
        });
  }
  void bookmarks() {
    List<String> pins = new ArrayList<>();
    for (String k : prefs.getAll().keySet())
      if (k.startsWith("pin") && prefs.getBoolean(k, false))
        pins.add(k);
    Collections.sort(pins);
    if (pins.isEmpty()) {
      toast("Tap the star beside a replay date to save it.");
      return;
    }
    String[] labels = new String[pins.size()];
    for (int i = 0; i < labels.length; i++) labels[i] = pretty(pins.get(i).substring(4));
    options("Saved dates", labels, j -> {
      String k = pins.get(j);
      int id = k.charAt(3) - '0';
      tab = 0;
      if (id == period)
        jump(find(k.substring(4)));
      else {
        prefs.edit().putString("reopen", k.substring(4)).apply();
        load(id, -1);
      }
    });
  }
  void open(String url) {
    try {
      startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
    } catch (ActivityNotFoundException e) {
      toast("No browser available");
    }
  }
  void share() {
    stop();
    String link = SITE + "#view=replay&p=" + PERIOD[period] + "&d=" + date(day);
    startActivity(Intent.createChooser(
        new Intent(Intent.ACTION_SEND)
            .setType("text/plain")
            .putExtra(Intent.EXTRA_TEXT,
                "QUORUM • Fictional session, " + pretty(date(day)) + "\n" + link),
        "Share replay"));
  }
  void movie(boolean shortClip) {
    stop();
    String asset = shortClip ? "demo.mp4" : "walkthrough.mp4";
    Dialog dialog = new Dialog(this, android.R.style.Theme_Material_NoActionBar);
    LinearLayout box = col();
    box.setBackgroundColor(BG);
    pad(box, 16, 32);
    box.setGravity(Gravity.CENTER);
    box.addView(txt(shortClip ? "Highlights" : "Website walkthrough", 19, FG, true));
    VideoView video = new VideoView(this);
    FrameLayout frame = new FrameLayout(this);
    frame.addView(video, new FrameLayout.LayoutParams(W, W, Gravity.CENTER));
    box.addView(frame, new LinearLayout.LayoutParams(W, 0, 1));
    MediaController controls = new MediaController(this);
    video.setMediaController(controls);
    controls.setAnchorView(video);
    TextView info = txt("Preparing offline video…", 12, DIM, false);
    box.addView(info);
    if (!shortClip)
      action(box, "Jump to chapter", false,
          ()
              -> options("Website tour",
                  new String[] {"0:00  Getting started", "0:20  Replay", "0:40  Five votes",
                      "1:00  Timing", "1:20  Factor lab", "1:40  Results", "2:00  Monthly returns",
                      "2:20  Timeline", "2:40  Evidence", "3:00  Interpreting results",
                      "3:20  Audit", "3:40  Sharing"},
                  i -> {
                    video.seekTo(20000 * i);
                    video.start();
                  }));
    action(box, "Close video", false, dialog::dismiss);
    dialog.setContentView(box);
    dialog.setOnDismissListener(d -> {
      controls.hide();
      video.stopPlayback();
    });
    dialog.show();
    video.setOnErrorListener((v, w, x) -> {
      info.setText("Playback unavailable on this device.");
      return true;
    });
    video.setOnPreparedListener(v -> {
      info.setText("Offline   ·   AI narration   ·   Tap video for controls");
      video.start();
    });
    new Thread(() -> {
      try {
        File file = new File(getCacheDir(), asset);
        try (InputStream in = getAssets().open(asset)) {
          if (file.length() != in.available()) {
            try (OutputStream out = new FileOutputStream(file)) {
              copy(in, out);
            }
          }
        }
        ui.post(() -> {
          if (dialog.isShowing())
            video.setVideoPath(file.getAbsolutePath());
        });
      } catch (Exception ex) {
        ui.post(() -> info.setText("Unable to open the bundled video."));
      }
    }).start();
  }
  void export(String name) {
    pending = name;
    String mime = name.endsWith(".pdf") ? "application/pdf"
        : name.endsWith(".json")        ? "application/json"
                                        : "text/csv";
    String filename = "QUORUM-"
        + (name.endsWith(".csv") && !name.startsWith("histories") ? PERIOD[period] + "-" : "")
        + name;
    if (Build.VERSION.SDK_INT >= 29) {
      ContentValues meta = new ContentValues();
      meta.put(android.provider.MediaStore.MediaColumns.DISPLAY_NAME, filename);
      meta.put(android.provider.MediaStore.MediaColumns.MIME_TYPE, mime);
      meta.put(android.provider.MediaStore.MediaColumns.IS_PENDING, 1);
      try {
        Uri item = getContentResolver().insert(
            android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI, meta);
        if (item != null) {
          if (writeFile(item, name)) {
            meta.clear();
            meta.put(android.provider.MediaStore.MediaColumns.IS_PENDING, 0);
            getContentResolver().update(item, meta, null, null);
            toast("Saved to Downloads");
            return;
          } else
            getContentResolver().delete(item, null, null);
        }
      } catch (RuntimeException ignored) { /* Device has no accessible downloads collection. */
      }
    }
    try {
      startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT)
                                 .addCategory(Intent.CATEGORY_OPENABLE)
                                 .setType(mime)
                                 .putExtra(Intent.EXTRA_TITLE, filename),
          42);
    } catch (ActivityNotFoundException e) {
      toast("No file picker available");
    }
  }
  void csv(StringBuilder b, JSONArray rows, String fields) {
    b.append(fields).append('\n');
    for (int j = 0; j < rows.length(); j++) {
      JSONObject row = at(rows, j);
      boolean first = true;
      for (String key : fields.split(",")) {
        if (!first)
          b.append(',');
        first = false;
        b.append('"')
            .append(row.isNull(key) ? "" : row.optString(key).replace("\"", "\"\""))
            .append('"');
      }
      b.append('\n');
    }
  }
  protected void onActivityResult(int request, int result, Intent data) {
    super.onActivityResult(request, result, data);
    if (request != 42 || result != RESULT_OK || data == null || pending == null)
      return;
    toast(writeFile(data.getData(), pending) ? "File saved" : "Could not save this file.");
  }
  boolean writeFile(Uri uri, String name) {
    try (OutputStream out = getContentResolver().openOutputStream(uri)) {
      if (!name.endsWith(".csv")) {
        try (InputStream in = getAssets().open(name)) {
          copy(in, out);
        }
      } else {
        StringBuilder s = new StringBuilder();
        if (name.equals("ledger.csv"))
          csv(s, days,
              "date,open,high,low,close,volume,votes,labels,action,reason,fill,fee,qty,cash,units,"
              + "value,drawdown,net,halted");
        else if (name.equals("histories.csv"))
          csv(s, paths, "seed,rate,double,drawdown,halted,trades,hits,hold,muted");
        else {
          csv(s, new JSONArray().put(summary),
              "net,rate,drawdown,count,fees,wins,worst,breaches,hits");
          csv(s, months, "month,rate,net,met");
          csv(s, trades, "entry,exit,net,pct,duration,reason");
        }
        out.write(s.toString().getBytes(StandardCharsets.UTF_8));
      }
      return true;
    } catch (Exception e) {
      return false;
    }
  }
}
