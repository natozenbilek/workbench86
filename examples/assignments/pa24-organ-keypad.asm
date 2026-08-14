; PA24: Organ / piano (keypad)
; Keys 1 to 8 play C4 to C5 with the simulator's TONE call: 300 ms at the
; note's frequency, then NOTOFF. Other keys are ignored; it runs for ever.
; TONE and NOTOFF exist only in the simulator, not in the board's monitor.
        ORG     0800H
        INCLUDE PATCALLS.INC

        ; Wait for a key. GETIN gives FFH when none is waiting.
KEY:    MOV     AH,GETIN
        INT     28H
        CMP     AL,'1'
        JB      KEY             ; below '1': ignored
        CMP     AL,'8'
        JA      KEY             ; above '8' (FFH too): ignored

        ; Key '1'..'8' -> entry 0..7 of FREQS, 2 bytes an entry
        SUB     AL,'1'
        MOV     BL,AL
        MOV     BH,0
        SHL     BX,1
        MOV     BX,[BX+FREQS]   ; BX = frequency in Hz
        MOV     CX,300          ; CX = length in ms
        MOV     AH,TONE
        INT     28H
        MOV     AH,NOTOFF
        INT     28H
        JMP     KEY

FREQS   DW      262             ; key 1: C4
        DW      294             ; key 2: D4
        DW      330             ; key 3: E4
        DW      349             ; key 4: F4
        DW      392             ; key 5: G4
        DW      440             ; key 6: A4
        DW      494             ; key 7: B4
        DW      523             ; key 8: C5
