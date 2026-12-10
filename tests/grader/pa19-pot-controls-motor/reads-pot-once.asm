; PA19, made wrong on purpose: the pot is read once, before the loop;
; the loop only writes that same value to the DAC again and again.
        ORG     0700H
        INCLUDE PATCALLS.INC

        CALL    READ_POT
AGAIN:  CALL    SET_MOTOR       ; AL is kept: SET_MOTOR gives it back
        MOV     CX,1740         ; rest about 2.2 ms
IDLE:   LOOP    IDLE
        JMP     AGAIN

; READ_POT: one ADC conversion of the potentiometer.
; Out: AL = the pot value. Also changes AH.
READ_POT:
        MOV     AL,00H          ; mode 00H: Port 2 reads the ADC
        OUT     UMODEREG,AL
        MOV     AL,0AH          ; WR (bit 1) and RD (bit 3) are outputs,
        OUT     UPORT1CTL,AL    ; BSY (bit 2) is read
        MOV     AL,02H          ; WR high, RD low
        OUT     UPORT1,AL
        MOV     AL,00H          ; WR low: the conversion starts
        OUT     UPORT1,AL
        MOV     AL,02H          ; WR high again
        OUT     UPORT1,AL
WAITBSY:
        IN      AL,UPORT1       ; BSY high: the value is ready
        AND     AL,04H
        JZ      WAITBSY
        IN      AL,UPORT2       ; RD is low: Port 2 gives the value
        MOV     AH,AL
        MOV     AL,08H          ; RD high, WR low
        OUT     UPORT1,AL
        MOV     AL,AH
        RET

; SET_MOTOR: the DAC gets AL. Changes AH.
SET_MOTOR:
        MOV     AH,AL
        MOV     AL,01H          ; only EN (bit 0) is an output now
        OUT     UPORT1CTL,AL
        MOV     AL,00H          ; EN low
        OUT     UPORT1,AL
        MOV     AL,03H          ; mode 03H: Port 2 drives the DAC
        OUT     UMODEREG,AL
        MOV     AL,AH
        OUT     UPORT2,AL
        RET
