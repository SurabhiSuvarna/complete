import { useNavigate } from "react-router-dom";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Plus, FilePlus, UploadCloud, Eye } from "lucide-react";

export function CertificateIssuance() {
  const navigate = useNavigate();

  return (
    <div>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon" className="w-9 h-9">
            <Plus className="w-4 h-4" />
          </Button>
        </PopoverTrigger>

        <PopoverContent className="p-2">
          <div className="space-y-1">

            <PopoverPrimitive.Close asChild>
              <button
                className="w-full text-left rounded hover:bg-accent"
                onClick={() => navigate("/certificate-form")}
              >
                <div className="flex items-center gap-3 px-3 py-2">
                  <FilePlus className="w-4 h-4" />
                  <div>
                    <div className="font-medium text-sm">Create Certificate</div>
                    <div className="text-xs text-muted-foreground">
                      Create a new verifiable certificate
                    </div>
                  </div>
                </div>
              </button>
            </PopoverPrimitive.Close>

            <PopoverPrimitive.Close asChild>
              <button
                className="w-full text-left rounded hover:bg-accent"
                onClick={() => navigate("/certificates/upload")}
              >
                <div className="flex items-center gap-3 px-3 py-2">
                  <UploadCloud className="w-4 h-4" />
                  <div>
                    <div className="font-medium text-sm">Upload Certificate</div>
                    <div className="text-xs text-muted-foreground">
                      Upload an already-issued certificate
                    </div>
                  </div>
                </div>
              </button>
            </PopoverPrimitive.Close>

            <PopoverPrimitive.Close asChild>
              <button
                className="w-full text-left rounded hover:bg-accent"
                onClick={() => navigate("/seecertificates")}
              >
                <div className="flex items-center gap-3 px-3 py-2">
                  <Eye className="w-4 h-4" />
                  <div>
                    <div className="font-medium text-sm">See Certificates</div>
                    <div className="text-xs text-muted-foreground">
                      View all your certificates
                    </div>
                  </div>
                </div>
              </button>
            </PopoverPrimitive.Close>

          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
