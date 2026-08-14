; PA23: Piezo on S key
; Reads keys from the keypad. Each S plays 100 periods on the piezo, 1 ms
; low then 1 ms high (500 Hz, about 200 ms); every other key is ignored.
        ORG     0800H
        INCLUDE PATCALLS.INC

        MOV     AL,20H          ; Port 1 bit 5 (piezo) is an output
        OUT     UPORT1CTL,AL

KEY:    MOV     AH,GETIN        ; AL = next key, FFH if none
        INT     28H
        CMP     AL,'S'          ; only upper-case S starts a tone
        JNE     KEY

        MOV     CX,100          ; 100 periods
        ; On the board INT 28H may change registers, so the period count
        ; waits on the stack during the two WT1MS calls.
PERIOD: PUSH    CX
        MOV     AL,00H          ; low half
        OUT     UPORT1,AL
        MOV     AH,WT1MS
        INT     28H
        MOV     AL,20H          ; high half
        OUT     UPORT1,AL
        MOV     AH,WT1MS
        INT     28H
        POP     CX
        LOOP    PERIOD
        JMP     KEY             ; the line stays high until the next tone
