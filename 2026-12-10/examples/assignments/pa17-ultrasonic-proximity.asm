; PA17: Ultrasonic proximity
; Keeps the ultrasonic transmitter on and watches the receiver. When an
; echo comes back, the piezo sounds one alarm round (100 periods of about
; 0.63 ms, about 1.6 kHz) with the transmitter off; then it watches again.
        ORG     0300H
        INCLUDE PATCALLS.INC

        MOV     AL,60H          ; bit 5 (piezo) and bit 6 (transmitter) out
        OUT     UPORT1CTL,AL

WATCH:  MOV     AL,40H          ; transmitter on, piezo low
        OUT     UPORT1,AL
ECHO:   IN      AL,UPORT1       ; receiver (bit 7) reads 0 on an echo
        TEST    AL,80H
        JNZ     ECHO

        MOV     BL,100          ; one round: 100 periods
PERIOD: MOV     AL,00H          ; piezo low, transmitter off
        OUT     UPORT1,AL
        CALL    HALF
        MOV     AL,20H          ; piezo high, transmitter off
        OUT     UPORT1,AL
        CALL    HALF
        DEC     BL
        JNZ     PERIOD
        JMP     WATCH           ; its 40H write is the round's last fall

; HALF: half a period, about 0.31 ms at 8 MHz (with the OUT and the
; instructions around the call). Changes CX.
HALF:   MOV     CX,248
H_WAIT: LOOP    H_WAIT
        RET
