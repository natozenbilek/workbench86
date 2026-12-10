; PA09: Copy string
; Copies the 0-terminated string at 1000H to 2000H, its 0 byte included,
; and stops right after that 0 byte.
        ORG     0200H

        MOV     SI,1000H        ; SI: where we read
        MOV     DI,2000H        ; DI: where we write
COPY:   MOV     AL,[SI]         ; read one byte
        MOV     [DI],AL         ; write it, even when it is the 0
        INC     SI
        INC     DI
        CMP     AL,00H          ; was that the terminator?
        JNE     COPY            ; no: copy the next byte

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
