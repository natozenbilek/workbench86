; PA11: Store the largest (unsigned) of the words at 2500H, 2600H, 2700H at 2800H.
        ORG     0500H

        ; your code here

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
