; PA19: Pot controls motor
; The motor's speed follows the potentiometer: a short main loop calls
; READ_POT (ADC) and SET_MOTOR (DAC), rests about 2.2 ms and goes again.
; Every jump and call is relative, so the code works at any load address.
        ORG     0700H
        INCLUDE PATCALLS.INC

AGAIN:  CALL    READ_POT        ; AL = where the pot is now
        CALL    SET_MOTOR       ; the DAC gets AL
        MOV     CX,1740         ; rest about 2.2 ms (8 MHz)
IDLE:   LOOP    IDLE
        JMP     AGAIN

; READ_POT: one ADC conversion of the potentiometer.
; Out: AL = the pot value. Also changes AH.
READ_POT:
        MOV     AL,00H          ; mode 00H: Port 2 listens to the ADC
        OUT     UMODEREG,AL
        MOV     AL,0AH          ; Port 1 drives WR (bit 1) and RD (bit 3);
        OUT     UPORT1CTL,AL    ; BSY (bit 2) stays an input
        MOV     AL,02H          ; WR up, RD down (RD stays down below)
        OUT     UPORT1,AL
        MOV     AL,00H          ; WR down: this edge starts the conversion
        OUT     UPORT1,AL
        MOV     AL,02H          ; WR back up
        OUT     UPORT1,AL
WAITBSY:
        IN      AL,UPORT1       ; BSY = 1 once the result is ready
        AND     AL,04H
        JZ      WAITBSY
        IN      AL,UPORT2       ; with RD down, Port 2 holds the result
        MOV     AH,AL           ; park it while AL is busy with the port
        MOV     AL,08H          ; RD up, WR down
        OUT     UPORT1,AL
        MOV     AL,AH
        RET

; SET_MOTOR: drives the motor at the speed in AL through the DAC.
; In: AL = speed. Changes AH.
SET_MOTOR:
        MOV     AH,AL           ; park the speed
        MOV     AL,01H          ; Port 1 now drives only EN (bit 0) ...
        OUT     UPORT1CTL,AL
        MOV     AL,00H          ; ... and holds it low
        OUT     UPORT1,AL
        MOV     AL,03H          ; mode 03H: Port 2 feeds the DAC
        OUT     UMODEREG,AL
        MOV     AL,AH
        OUT     UPORT2,AL
        RET
