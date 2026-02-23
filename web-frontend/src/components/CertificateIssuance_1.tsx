import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Plus, FilePlus, UploadCloud } from "lucide-react";
import { useNavigate } from 'react-router-dom';

export function CertificateIssuance() {
  const navigate = useNavigate();

  return (
    <div>
      <Popover>
        <PopoverTrigger>
          <Button variant="ghost" size="icon" className="w-9 h-9">
            <Plus className="w-4 h-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <FilePlus className="w-5 h-5" />
              <div>
                <div className="font-medium">Create Certificate</div>
                <div className="text-sm text-muted-foreground">Create a new verifiable certificate</div>
              </div>
              <div className="ml-auto">
                <div role="button" tabIndex={0} className="px-2 py-1 rounded bg-white/5 cursor-pointer" onClick={() => navigate('/certificates/new')}>Create</div>
              </div>
            </div>

            <div className="flex items-center gap-3 opacity-80">
              <UploadCloud className="w-5 h-5" />
              <div>
                <div className="font-medium">Upload Certificate</div>
                <div className="text-sm text-muted-foreground">Upload an already-issued certificate</div>
              </div>
              <div className="ml-auto">
                <div role="button" tabIndex={0} className="px-2 py-1 rounded bg-white/5 cursor-pointer" onClick={() => navigate('/certificates/upload')}>Upload</div>
              </div>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
