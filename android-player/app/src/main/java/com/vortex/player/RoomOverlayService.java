package com.vortex.player;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.os.Build;
import android.os.IBinder;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import android.provider.Settings;
import android.webkit.CookieManager;

import org.json.JSONObject;

import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

public class RoomOverlayService extends Service {
    public static final String ACTION_SHOW = "com.vortex.player.SHOW_ROOM_OVERLAY";
    public static final String EXTRA_MATCH_ID = "match_id";
    public static final String EXTRA_TELEGRAM_INIT_DATA = "telegram_init_data";
    public static final String EXTRA_SESSION_COOKIE = "session_cookie";
    private static final String CHANNEL_ID = "vortex_room_overlay";
    private static final String API = "https://vortex-api-kyu4.onrender.com";
    private WindowManager windowManager;
    private View panel;
    private View collapsed;
    private EditText roomName;
    private TextView status;
    private String matchId = "";
    private String telegramInitData = "";
    private String sessionCookie = "";
    private boolean minimized = false;
    private WindowManager.LayoutParams params;

    @Override
    public void onCreate() {
        super.onCreate();
        createNotificationChannel();
        startForeground(7103, buildNotification());
        windowManager = (WindowManager) getSystemService(WINDOW_SERVICE);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_SHOW.equals(intent.getAction())) {
            matchId = intent.getStringExtra(EXTRA_MATCH_ID) == null ? "" : intent.getStringExtra(EXTRA_MATCH_ID);
            telegramInitData = intent.getStringExtra(EXTRA_TELEGRAM_INIT_DATA) == null ? "" : intent.getStringExtra(EXTRA_TELEGRAM_INIT_DATA);
            sessionCookie = intent.getStringExtra(EXTRA_SESSION_COOKIE) == null ? "" : intent.getStringExtra(EXTRA_SESSION_COOKIE);
            showPanel();
        }
        return START_NOT_STICKY;
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = new NotificationChannel(CHANNEL_ID, "VORTEX room overlay", NotificationManager.IMPORTANCE_LOW);
            channel.setDescription("Плавающая панель названия комнаты Block Strike");
            ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).createNotificationChannel(channel);
        }
    }

    private Notification buildNotification() {
        Notification.Builder builder = Build.VERSION.SDK_INT >= 26
            ? new Notification.Builder(this, CHANNEL_ID) : new Notification.Builder(this);
        return builder.setContentTitle("VORTEX · панель комнаты")
            .setContentText("Панель готова для ввода названия комнаты.")
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setOngoing(true).build();
    }

    private int overlayType() {
        return Build.VERSION.SDK_INT >= 26
            ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
            : WindowManager.LayoutParams.TYPE_PHONE;
    }

    private void showPanel() {
        if (Build.VERSION.SDK_INT >= 23 && !Settings.canDrawOverlays(this)) {
            stopSelf();
            return;
        }
        removeViews();
        panel = buildPanel();
        params = new WindowManager.LayoutParams(
            dp(330),
            WindowManager.LayoutParams.WRAP_CONTENT,
            overlayType(),
            WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        );
        params.gravity = Gravity.TOP | Gravity.CENTER_HORIZONTAL;
        params.y = dp(58);
        windowManager.addView(panel, params);
    }

    private View buildPanel() {
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(14), dp(12), dp(14), dp(12));
        card.setBackground(roundRect(0xF21D192B, 0xFF9873D0, dp(16)));
        card.setElevation(dp(12));

        LinearLayout head = new LinearLayout(this);
        head.setGravity(Gravity.CENTER_VERTICAL);
        TextView brand = text("VORTEX  /  ROOM SETUP", 11, 0xFFDCCBFF, true);
        head.addView(brand, new LinearLayout.LayoutParams(0, dp(34), 1));
        Button minimize = button("—");
        Button close = button("×");
        head.addView(minimize, new LinearLayout.LayoutParams(dp(38), dp(34)));
        head.addView(close, new LinearLayout.LayoutParams(dp(38), dp(34)));
        card.addView(head);

        TextView label = text("ВВЕДИ НАЗВАНИЕ КОМНАТЫ BLOCK STRIKE", 9, 0xFFBDB0D3, true);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, dp(28));
        lp.topMargin = dp(4);
        card.addView(label, lp);

        roomName = new EditText(this);
        roomName.setSingleLine(true);
        roomName.setTextSize(14);
        roomName.setTextColor(0xFFFFFFFF);
        roomName.setHintTextColor(0xFF9D93AF);
        roomName.setHint("Например, VORTEX CW 24");
        roomName.setPadding(dp(11), 0, dp(11), 0);
        roomName.setBackground(roundRect(0xFF302942, 0xFF55436F, dp(10)));
        card.addView(roomName, new LinearLayout.LayoutParams(-1, dp(44)));

        status = text("Название увидят все участники матча.", 9, 0xFFB9ADC9, false);
        LinearLayout.LayoutParams statusLp = new LinearLayout.LayoutParams(-1, dp(28));
        statusLp.topMargin = dp(3);
        card.addView(status, statusLp);

        Button send = button("ОТПРАВИТЬ НАЗВАНИЕ");
        LinearLayout.LayoutParams sendLp = new LinearLayout.LayoutParams(-1, dp(42));
        sendLp.topMargin = dp(3);
        card.addView(send, sendLp);

        minimize.setOnClickListener(v -> minimizePanel());
        close.setOnClickListener(v -> stopSelf());
        send.setOnClickListener(v -> submitName(send));
        head.setOnTouchListener(new DragTouchListener());
        return card;
    }

    private void minimizePanel() {
        removeViews();
        minimized = true;
        TextView bubble = text("VX", 13, 0xFFFFFFFF, true);
        bubble.setGravity(Gravity.CENTER);
        bubble.setBackground(roundRect(0xF27850B8, 0xFFC9A8FF, dp(30)));
        bubble.setElevation(dp(12));
        collapsed = bubble;
        WindowManager.LayoutParams small = new WindowManager.LayoutParams(dp(52), dp(52), overlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
            PixelFormat.TRANSLUCENT);
        small.gravity = Gravity.TOP | Gravity.END;
        small.x = dp(14); small.y = dp(110);
        params = small;
        windowManager.addView(collapsed, small);
        collapsed.setOnTouchListener(new DragTouchListener());
    }

    private void submitName(Button send) {
        String value = roomName.getText().toString().trim().replaceAll("\\s+", " ");
        if (value.isEmpty() || value.length() > 40) {
            status.setText("Название должно быть от 1 до 40 символов.");
            return;
        }
        send.setEnabled(false);
        send.setText("ОТПРАВЛЯЕМ…");
        new Thread(() -> {
            HttpURLConnection connection = null;
            try {
                URL url = new URL(API + "/api/v1/matches/" + matchId + "/room/name");
                connection = (HttpURLConnection) url.openConnection();
                connection.setRequestMethod("POST");
                connection.setConnectTimeout(10000);
                connection.setReadTimeout(10000);
                connection.setDoOutput(true);
                connection.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                if (!telegramInitData.isEmpty()) connection.setRequestProperty("X-Telegram-Init-Data", telegramInitData);
                String cookies = sessionCookie;
                if (cookies.isEmpty()) cookies = CookieManager.getInstance().getCookie(API);
                if (cookies != null && !cookies.isEmpty()) connection.setRequestProperty("Cookie", cookies);
                JSONObject body = new JSONObject(); body.put("room_name", value);
                byte[] bytes = body.toString().getBytes("UTF-8");
                try (OutputStream output = connection.getOutputStream()) { output.write(bytes); }
                int code = connection.getResponseCode();
                if (code < 200 || code >= 300) {
                    String detail = "HTTP " + code;
                    try {
                        java.io.InputStream errorStream = connection.getErrorStream();
                        if (errorStream != null) {
                            java.io.ByteArrayOutputStream buffer = new java.io.ByteArrayOutputStream();
                            byte[] chunk = new byte[1024]; int count;
                            while ((count = errorStream.read(chunk)) != -1) buffer.write(chunk, 0, count);
                            String response = buffer.toString("UTF-8");
                            if (!response.isEmpty()) detail += ": " + response.substring(0, Math.min(180, response.length()));
                        }
                    } catch (Exception ignored) {}
                    throw new Exception(detail);
                }
                runOnUiThread(() -> {
                    Toast.makeText(this, "Название комнаты отправлено всем игрокам.", Toast.LENGTH_SHORT).show();
                    stopSelf();
                });
            } catch (Exception error) {
                String message = error.getMessage() == null ? "Не удалось отправить название." : error.getMessage();
                runOnUiThread(() -> {
                    if (status != null) status.setText("Ошибка: " + message);
                    if (send != null) { send.setEnabled(true); send.setText("ПОВТОРИТЬ ОТПРАВКУ"); }
                });
            } finally {
                if (connection != null) connection.disconnect();
            }
        }).start();
    }

    private void runOnUiThread(Runnable action) {
        new android.os.Handler(getMainLooper()).post(action);
    }

    private TextView text(String value, int size, int color, boolean bold) {
        TextView view = new TextView(this);
        view.setText(value); view.setTextSize(size); view.setTextColor(color);
        if (bold) view.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        return view;
    }

    private Button button(String value) {
        Button view = new Button(this);
        view.setText(value); view.setTextSize(9); view.setTextColor(0xFFFFFFFF);
        view.setAllCaps(false);
        view.setBackground(roundRect(0xFF7952B5, 0xFFAA89E3, dp(10)));
        return view;
    }

    private android.graphics.drawable.GradientDrawable roundRect(int color, int stroke, int radius) {
        android.graphics.drawable.GradientDrawable d = new android.graphics.drawable.GradientDrawable();
        d.setColor(color); d.setCornerRadius(radius); d.setStroke(dp(1), stroke);
        return d;
    }

    private int dp(int value) { return (int) (value * getResources().getDisplayMetrics().density + 0.5f); }

    private class DragTouchListener implements View.OnTouchListener {
        private int startX, startY;
        private float touchX, touchY;
        private boolean dragged;
        @Override public boolean onTouch(View view, MotionEvent event) {
            if (params == null) return false;
            if (event.getAction() == MotionEvent.ACTION_DOWN) {
                startX = params.x; startY = params.y; touchX = event.getRawX(); touchY = event.getRawY(); dragged = false; return true;
            }
            if (event.getAction() == MotionEvent.ACTION_MOVE) {
                int dx = (int) (event.getRawX() - touchX), dy = (int) (event.getRawY() - touchY);
                if (Math.abs(dx) + Math.abs(dy) > dp(5)) dragged = true;
                params.x = startX + dx;
                params.y = startY + dy;
                try { windowManager.updateViewLayout(panel != null ? panel : collapsed, params); } catch (Exception ignored) {}
                return true;
            }
            if (event.getAction() == MotionEvent.ACTION_UP) {
                if (view == collapsed && !dragged) { removeViews(); minimized = false; showPanel(); }
                return true;
            }
            return true;
        }
    }

    private void removeViews() {
        try { if (panel != null) windowManager.removeView(panel); } catch (Exception ignored) {}
        try { if (collapsed != null) windowManager.removeView(collapsed); } catch (Exception ignored) {}
        panel = null; collapsed = null;
    }

    @Override public void onDestroy() {
        removeViews();
        super.onDestroy();
    }

    @Override public IBinder onBind(Intent intent) { return null; }
}
