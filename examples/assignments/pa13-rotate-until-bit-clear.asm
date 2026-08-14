; PA13: Rotate until bit clear
; Puts F800H at 1400H, then rotates that word right one bit at a time
; until bit 12 is 0: F800H, 7C00H, 3E00H, 1F00H, 0F80H.
        ORG     0400H

        ; A memory operand with a number has no register to give the
        ; size, so WORD PTR says that the instruction works on a word.
        MOV     WORD PTR [1400H],0F800H
AGAIN:  ROR     WORD PTR [1400H],1 ; bit 0 goes into bit 15; RCR would
                                ; bring the old carry in instead
        TEST    WORD PTR [1400H],1000H ; bit 12; TEST changes no data
        JNZ     AGAIN           ; still 1: rotate once more

        MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
