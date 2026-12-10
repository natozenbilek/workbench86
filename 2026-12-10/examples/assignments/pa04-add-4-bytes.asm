; PA04: Add 4 bytes
; Adds the bytes at 4000H..4003H and stores the low byte of the sum
; at 4004H. Any carry out of AL is dropped.
        ORG     0200H

        MOV     AL,[4000H]      ; first byte
        ADD     AL,[4001H]      ; + second
        ADD     AL,[4002H]      ; + third
        ADD     AL,[4003H]      ; + fourth
        MOV     [4004H],AL      ; one byte: 4005H, 4006H untouched

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
