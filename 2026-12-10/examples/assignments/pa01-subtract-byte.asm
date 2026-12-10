; PA01: Subtract byte
; Takes the byte at 1000H away from the constant 80H and stores the
; 8-bit difference at 2000H. A borrow past 00H simply wraps around.
        ORG     0300H

        MOV     AL,80H          ; AL = 80H, the number we subtract from
        SUB     AL,[1000H]      ; AL = 80H - [1000H], kept to 8 bits
        MOV     [2000H],AL      ; AL is a byte, so only 2000H is written

        MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
