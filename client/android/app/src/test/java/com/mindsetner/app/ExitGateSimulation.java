package com.mindsetner.app;

// Plain Java simulation with no Android messaging API, phone number, or SMS permission.
public final class ExitGateSimulation {
    static void check(boolean ok){if(!ok)throw new AssertionError();}
    public static void main(String[] args) {
        ExitGate gate=new ExitGate(false);
        long time=1000000;
        int simulated=0;
        double[] distances={20,90,102,125,101,128,135,165,105,103,150,180};
        for(double distance:distances){
            ExitGate.Action action=gate.accept(time,time,distance,100,10);
            check(!ExitGate.shouldSend(action,true,true));
            check(!ExitGate.shouldSend(action,false,false));
            if(ExitGate.shouldSend(action,false,true))simulated++;
            time+=6000;
        }
        check(simulated==1);
        gate=new ExitGate(gate.outside);
        check(gate.accept(time,time,170,100,10)==ExitGate.Action.NONE);
        time+=6000;
        check(gate.accept(time,time,82,100,10)==ExitGate.Action.NONE);
        time+=6000;
        check(gate.accept(time,time,72,100,10)==ExitGate.Action.RETURN);
        time+=6000;
        check(gate.accept(time,time-40000,250,100,8)==ExitGate.Action.NONE);
        check(gate.accept(time,time,240,100,70)==ExitGate.Action.NONE);
        time+=6000;
        check(gate.accept(time,time,250,100,7)==ExitGate.Action.NONE);
        time+=6000;
        check(gate.accept(time,time,275,100,7)==ExitGate.Action.EXIT);
        check(!ExitGate.retry("sent",1,65000));
        check(!ExitGate.retry("sending",1,65000));
        check(!ExitGate.retry("delivered",1,65000));
        check(!ExitGate.retry("failed",1,65000));
        check(!ExitGate.retry("no_service",1,30000));
        check(ExitGate.retry("no_service",2,65000));
        check(!ExitGate.retry("no_service",3,65000));
        String body=ExitGate.text(0,-89.999999,-179.999999);
        check(body.contains("1970-01-01 00:00 UTC") && body.contains("?q=-89.999999,-179.999999") && body.length()<=160);
        System.out.println("PASS internet/permission gates, exit, jitter, restart, return, accuracy, stale GPS, retry limits, map and UTC. No SMS sent.");
    }
}
