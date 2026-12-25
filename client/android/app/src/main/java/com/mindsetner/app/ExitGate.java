package com.mindsetner.app;

/** One alert per confirmed exit. Require a confirmed return to re-arm. */
final class ExitGate {
    enum Action { NONE, EXIT, RETURN }
    boolean outside;
    private long candidate, last;
    ExitGate(boolean outside) { this.outside=outside; }

    Action accept(long now,long captured,double distance,double radius,double accuracy) {
        if (captured<=last || now-captured>30000 || captured>now+1000 ||
            !Double.isFinite(accuracy) || accuracy<=0 || accuracy>25 ||
            !Double.isFinite(distance) || !Double.isFinite(radius) || radius<25 || radius>100000) return Action.NONE;
        last=captured;
        double margin=Math.max(5,accuracy);
        boolean crossing=outside ? distance<radius-margin : distance>radius+margin;
        if (!crossing) { candidate=0; return Action.NONE; }
        if (candidate==0 || captured-candidate>45000) { candidate=captured; return Action.NONE; }
        if (captured-candidate<5000) return Action.NONE;
        candidate=0;
        outside=!outside;
        return outside ? Action.EXIT : Action.RETURN;
    }

    static boolean shouldSend(Action action,boolean internet,boolean permitted) {
        return action==Action.EXIT && !internet && permitted;
    }

    static String text(long timestamp,double lat,double lng) {
        java.text.SimpleDateFormat utc=new java.text.SimpleDateFormat("yyyy-MM-dd HH:mm 'UTC'",java.util.Locale.US);
        utc.setTimeZone(java.util.TimeZone.getTimeZone("UTC"));
        return String.format(java.util.Locale.US,"MindCare wandering alert: outside safe zone at %s. https://maps.google.com/?q=%.6f,%.6f",
            utc.format(new java.util.Date(timestamp)),lat,lng);
    }

    static boolean retry(String status,int attempts,long elapsed) {
        // Retry only definitive failures before handoff, never an unknown or sent message.
        return "no_service".equals(status) && attempts<3 && elapsed>=60000 && elapsed<=600000;
    }
}